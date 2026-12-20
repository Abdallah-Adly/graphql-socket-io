import crypto from "crypto";
import {
    RegisterDto,
    VerifyAccountDto,
    ResendOtpDto,
    LoginDto,
    Verify2faDto,
    ForgotPasswordDto,
    ResetPasswordDto,
    GoogleLoginDto,
} from "../dto";
import { cacheProvider } from "../../../lib/cache/init";
import userRepository, { UserRepository } from "../../user/repository/user.repository";
import { generateOTPCode } from "../../../lib/utils/otp";
import { userExistError, userNotExist, userNotVerified, youAlreadyVerified } from "../../user/errors";
import {
    invalidOtp,
    invalidPassword,
    otpExpired,
    tooManyLoginAttempts,
    tokenRevoked,
} from "../errors";
import { toSeconds } from "../../../pkg/utils/time";
import { nodemailerProvider } from "../../../lib/email/init";
import { AppError } from "../../../lib/error/error";
import { comparePassword, hashPassword } from "../utils/hash";
import { generateAccessToken, generateRefreshToken, verifyToken } from "../utils/token";
import { MailProvider } from "../../../pkg/email/mail.interface";
import { verifyGoogleToken } from "../../../lib/utils/google-auth";
import { Provider } from "../enum/enum";
import { TUserPayload } from "../../../lib/interface/userPayload.interface";

export class AuthService {
    private readonly userRepository: UserRepository = userRepository;
    private readonly mailProvider: MailProvider = nodemailerProvider;

    private async safeSendMail(to: string, subject: string, html: string) {
        try {
            await this.mailProvider.send(to, subject, html);
        } catch (err: any) {
            console.warn(`[Mail Warning] Failed to send email to ${to}: ${err.message}`);
        }
    }

    async register(registerDto: RegisterDto) {
        // 1. Check if user already exists
        const userExist = await this.userRepository.findByEmailIncludeDeleted(registerDto.email);
        if (userExist) throw userExistError;

        // 2. Hash password
        const hashedPassword = await hashPassword(registerDto.password);

        // 3. Create user in DB
        const createdUser = await this.userRepository.create({
            ...registerDto,
            password: hashedPassword,
            provider: Provider.LOCAL,
            isVerified: false,
        });

        // 4. Generate and cache OTP in Redis (valid for 5 minutes)
        const code = generateOTPCode();
        await cacheProvider.set(
            `otp:verify:${registerDto.email}`,
            code,
            toSeconds(5, "minutes")
        );

        // 5. Send verification email
        await this.safeSendMail(
            registerDto.email,
            "Social App - Verify Your Account",
            `<h2>Welcome to Social App!</h2><p>Your account verification code is: <strong>${code}</strong></p><p>This code expires in 5 minutes.</p>`
        );

        return {
            id: (createdUser as any)._id,
            userName: createdUser.userName,
            email: createdUser.email,
            message: "Registration successful. Please check your email for the verification code.",
        };
    }

    async verifyAccount(dto: VerifyAccountDto) {
        const user = await this.userRepository.findByEmail(dto.email);
        if (!user) throw userNotExist;
        if (user.isVerified) throw youAlreadyVerified;

        const cachedCode = await cacheProvider.get(`otp:verify:${dto.email}`);
        if (!cachedCode) throw otpExpired;
        if (cachedCode !== dto.code) throw invalidOtp;

        await this.userRepository.updateById(user._id!, { isVerified: true });
        await cacheProvider.del(`otp:verify:${dto.email}`);

        return { message: "Account verified successfully. You can now log in." };
    }

    async resendOtp(dto: ResendOtpDto) {
        const user = await this.userRepository.findByEmail(dto.email);
        if (!user) throw userNotExist;
        if (user.isVerified) throw youAlreadyVerified;

        const code = generateOTPCode();
        await cacheProvider.set(
            `otp:verify:${dto.email}`,
            code,
            toSeconds(5, "minutes")
        );

        await this.safeSendMail(
            dto.email,
            "Social App - Resend Verification Code",
            `<p>Your new verification code is: <strong>${code}</strong></p>`
        );

        return { message: "A new verification code has been sent to your email." };
    }

    async login(dto: LoginDto) {
        const triesKey = `login-tries:${dto.email}`;
        let cachedTries = await cacheProvider.get(triesKey);

        if (cachedTries !== null && Number(cachedTries) <= 0) {
            throw tooManyLoginAttempts;
        }

        const user = await this.userRepository.findByEmail(dto.email);
        if (!user) {
            await this.handleFailedLoginAttempt(triesKey, cachedTries);
            throw invalidPassword;
        }

        if (!user.isVerified) {
            throw userNotVerified;
        }

        if (!user.password) {
            throw new AppError("Please log in using your social account provider (e.g. Google)", 400);
        }

        const match = await comparePassword(dto.password, user.password);
        if (!match) {
            await this.handleFailedLoginAttempt(triesKey, cachedTries);
            throw invalidPassword;
        }

        // Reset login attempts on successful credentials
        await cacheProvider.del(triesKey);

        // 2-Step Verification Check
        if (user.twoStepVerification) {
            const code = generateOTPCode();
            await cacheProvider.set(`otp:2fa:${user.email}`, code, toSeconds(5, "minutes"));
            await this.safeSendMail(
                user.email,
                "Social App - 2FA Login Code",
                `<p>Your two-step verification login code is: <strong>${code}</strong></p>`
            );
            return {
                requires2FA: true,
                message: "Two-step verification code sent to your email.",
            };
        }

        return this.issueTokens(user);
    }

    async verify2FALogin(dto: Verify2faDto) {
        const cachedCode = await cacheProvider.get(`otp:2fa:${dto.email}`);
        if (!cachedCode) throw otpExpired;
        if (cachedCode !== dto.code) throw invalidOtp;

        const user = await this.userRepository.findByEmail(dto.email);
        if (!user) throw userNotExist;

        await cacheProvider.del(`otp:2fa:${dto.email}`);
        return this.issueTokens(user);
    }

    async refreshToken(token?: string) {
        if (!token) {
            throw new AppError("Refresh token is required", 400);
        }

        let payload: TUserPayload;
        try {
            payload = verifyToken<TUserPayload>(token);
        } catch {
            throw tokenRevoked;
        }

        if (!payload.jti) {
            throw tokenRevoked;
        }

        // Check if session exists in Redis
        const storedUserId = await cacheProvider.get(`refreshToken:${payload.jti}`);
        if (!storedUserId) {
            throw tokenRevoked;
        }

        // Revoke the used refresh token (Token Rotation)
        await cacheProvider.del(`refreshToken:${payload.jti}`);

        // Issue new token pair
        const user = await this.userRepository.findById(storedUserId);
        if (!user) throw userNotExist;

        return this.issueTokens(user);
    }

    async logout(token?: string) {
        if (token) {
            try {
                const payload = verifyToken<TUserPayload>(token);
                if (payload.jti) {
                    await cacheProvider.del(`refreshToken:${payload.jti}`);
                }
            } catch {
                // Ignore decoding errors on logout
            }
        }
        return { message: "Logged out successfully" };
    }

    async forgotPassword(dto: ForgotPasswordDto) {
        const user = await this.userRepository.findByEmail(dto.email);
        if (!user) throw userNotExist;

        const code = generateOTPCode();
        await cacheProvider.set(`otp:reset:${dto.email}`, code, toSeconds(10, "minutes"));

        await this.safeSendMail(
            dto.email,
            "Social App - Password Reset Code",
            `<p>You requested a password reset. Your OTP code is: <strong>${code}</strong></p><p>This code expires in 10 minutes.</p>`
        );

        return { message: "Password reset code sent to your email." };
    }

    async resetPassword(dto: ResetPasswordDto) {
        const cachedCode = await cacheProvider.get(`otp:reset:${dto.email}`);
        if (!cachedCode) throw otpExpired;
        if (cachedCode !== dto.code) throw invalidOtp;

        const user = await this.userRepository.findByEmail(dto.email);
        if (!user) throw userNotExist;

        const hashedPassword = await hashPassword(dto.newPassword);
        await this.userRepository.updateById(user._id!, { password: hashedPassword });

        await cacheProvider.del(`otp:reset:${dto.email}`);

        return { message: "Password reset successfully. Please log in with your new password." };
    }

    async loginWithGoogle(dto: GoogleLoginDto) {
        const payload = await verifyGoogleToken(dto.idToken);
        if (!payload || !payload.email) {
            throw new AppError("Invalid Google token payload", 400);
        }

        let user: any = await this.userRepository.findByEmailIncludeDeleted(payload.email);
        if (user?.isDeleted) {
            throw new AppError("This account has been deleted", 403);
        }
        if (!user) {
            const userName = payload.name?.replace(/\s+/g, '_').toLowerCase() || payload.email.split('@')[0];
            user = await this.userRepository.create({
                userName: `${userName}_${crypto.randomInt(100, 999)}`,
                email: payload.email,
                avatar: payload.picture || "",
                provider: Provider.GOOGLE,
                isVerified: true,
            });
        }

        return this.issueTokens(user);
    }

    private async issueTokens(user: any) {
        const jti = crypto.randomUUID();
        const payload = {
            id: user._id.toString(),
            email: user.email,
            userName: user.userName,
        };

        const accessToken = generateAccessToken(payload);
        const refreshToken = generateRefreshToken({ ...payload, jti });

        // Store active session in Redis with 7 days TTL
        await cacheProvider.set(
            `refreshToken:${jti}`,
            user._id.toString(),
            toSeconds(7 * 24, "hours")
        );

        return {
            accessToken,
            refreshToken,
            user: {
                id: user._id,
                userName: user.userName,
                email: user.email,
                avatar: user.avatar,
                isPrivate: Boolean(user.isPrivate),
            },
        };
    }

    private async handleFailedLoginAttempt(key: string, cachedTries: string | null) {
        const maxAttempts = 5;
        const currentTries = cachedTries !== null ? Number(cachedTries) - 1 : maxAttempts - 1;
        await cacheProvider.set(key, currentTries.toString(), toSeconds(15, "minutes"));
    }
}

export default new AuthService();
