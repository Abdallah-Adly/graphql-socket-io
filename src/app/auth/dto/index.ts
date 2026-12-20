import { z } from "zod";
import { Gender } from "../enum/enum";

export const registerSchema = z.object({
    userName: z.string().min(3, "Username must be at least 3 characters").max(30).trim(),
    email: z.string().email("Invalid email format").trim().toLowerCase(),
    password: z.string().min(6, "Password must be at least 6 characters"),
    gender: z.nativeEnum(Gender).default(Gender.MALE),
    phoneNumber: z.string().trim().optional(),
});

export type RegisterDto = z.infer<typeof registerSchema>;

export const verifyAccountSchema = z.object({
    email: z.string().email().trim().toLowerCase(),
    code: z.string().length(6, "Verification code must be 6 digits").trim(),
});

export type VerifyAccountDto = z.infer<typeof verifyAccountSchema>;

export const resendOtpSchema = z.object({
    email: z.string().email().trim().toLowerCase(),
});

export type ResendOtpDto = z.infer<typeof resendOtpSchema>;

export const loginSchema = z.object({
    email: z.string().email().trim().toLowerCase(),
    password: z.string().min(1, "Password is required"),
});

export type LoginDto = z.infer<typeof loginSchema>;

export const verify2faSchema = z.object({
    email: z.string().email().trim().toLowerCase(),
    code: z.string().length(6, "2FA code must be 6 digits").trim(),
});

export type Verify2faDto = z.infer<typeof verify2faSchema>;

export const refreshTokenSchema = z
    .object({
        refreshToken: z.string().optional(),
    })
    .optional()
    .default({});

export type RefreshTokenDto = z.infer<typeof refreshTokenSchema>;

export const forgotPasswordSchema = z.object({
    email: z.string().email().trim().toLowerCase(),
});

export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
    email: z.string().email().trim().toLowerCase(),
    code: z.string().length(6, "Reset code must be 6 digits").trim(),
    newPassword: z.string().min(6, "New password must be at least 6 characters"),
});

export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;

export const googleLoginSchema = z.object({
    idToken: z.string().min(1, "Google ID token is required"),
});

export type GoogleLoginDto = z.infer<typeof googleLoginSchema>;
