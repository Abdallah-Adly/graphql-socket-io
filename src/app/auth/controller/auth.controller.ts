import { NextFunction, Request, Response } from "express";
import authService, { AuthService } from "../service/auth.service";
import { setCookies, clearCookies } from "../utils/setCookies";

export class AuthController {
    private readonly authService: AuthService = authService;

    register = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.authService.register(req.body);
            res.status(201).json({
                success: true,
                message: result.message,
                data: {
                    id: result.id,
                    userName: result.userName,
                    email: result.email,
                },
            });
        } catch (err) {
            next(err);
        }
    };

    verifyAccount = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.authService.verifyAccount(req.body);
            res.status(200).json({ success: true, message: result.message });
        } catch (err) {
            next(err);
        }
    };

    resendOtp = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.authService.resendOtp(req.body);
            res.status(200).json({ success: true, message: result.message });
        } catch (err) {
            next(err);
        }
    };

    login = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.authService.login(req.body);
            if ("requires2FA" in result && result.requires2FA) {
                return res.status(200).json({
                    success: true,
                    requires2FA: true,
                    message: result.message,
                });
            }

            const loginResult = result as { accessToken: string; refreshToken: string; user: any };
            setCookies(res, loginResult.accessToken, loginResult.refreshToken);

            res.status(200).json({
                success: true,
                message: "Logged in successfully",
                data: loginResult,
            });
        } catch (err) {
            next(err);
        }
    };

    verify2fa = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.authService.verify2FALogin(req.body);
            setCookies(res, result.accessToken, result.refreshToken);

            res.status(200).json({
                success: true,
                message: "2FA verified and logged in successfully",
                data: result,
            });
        } catch (err) {
            next(err);
        }
    };

    refreshToken = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const token = req.body?.refreshToken || req.cookies?.refresh_token;
            const result = await this.authService.refreshToken(token);
            setCookies(res, result.accessToken, result.refreshToken);

            res.status(200).json({
                success: true,
                message: "Token refreshed successfully",
                data: result,
            });
        } catch (err) {
            next(err);
        }
    };

    logout = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const token = req.body?.refreshToken || req.cookies?.refresh_token;
            const result = await this.authService.logout(token);
            clearCookies(res);

            res.status(200).json({ success: true, message: result.message });
        } catch (err) {
            next(err);
        }
    };

    forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.authService.forgotPassword(req.body);
            res.status(200).json({ success: true, message: result.message });
        } catch (err) {
            next(err);
        }
    };

    resetPassword = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.authService.resetPassword(req.body);
            res.status(200).json({ success: true, message: result.message });
        } catch (err) {
            next(err);
        }
    };

    googleLogin = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.authService.loginWithGoogle(req.body);
            setCookies(res, result.accessToken, result.refreshToken);

            res.status(200).json({
                success: true,
                message: "Logged in with Google successfully",
                data: result,
            });
        } catch (err) {
            next(err);
        }
    };
}

export default new AuthController();
