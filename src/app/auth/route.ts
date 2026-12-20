import { Router } from "express";
import authController from "./controller/auth.controller";
import { validate } from "../../lib/middleware/validation.middleware";
import {
    registerSchema,
    verifyAccountSchema,
    resendOtpSchema,
    loginSchema,
    verify2faSchema,
    refreshTokenSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    googleLoginSchema,
} from "./dto";

export const authRouter = Router();

// Registration & Email Verification
authRouter.post("/register", validate({ body: registerSchema }), authController.register);
authRouter.post("/verify-account", validate({ body: verifyAccountSchema }), authController.verifyAccount);
authRouter.post("/resend-otp", validate({ body: resendOtpSchema }), authController.resendOtp);

// Login & 2FA
authRouter.post("/login", validate({ body: loginSchema }), authController.login);
authRouter.post("/verify-2fa", validate({ body: verify2faSchema }), authController.verify2fa);

// Token Refresh & Revocation (Logout)
authRouter.post("/refresh-token", validate({ body: refreshTokenSchema }), authController.refreshToken);
authRouter.post("/logout", authController.logout);

// Password Reset Flow
authRouter.post("/forgot-password", validate({ body: forgotPasswordSchema }), authController.forgotPassword);
authRouter.post("/reset-password", validate({ body: resetPasswordSchema }), authController.resetPassword);

// OAuth 2.0 (Google Sign-In)
authRouter.post("/google", validate({ body: googleLoginSchema }), authController.googleLogin);
