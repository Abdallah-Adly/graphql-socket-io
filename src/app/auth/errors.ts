import { AppError } from "../../lib/error/error";

export const otpExpired = new AppError("OTP has expired. Please request a new code.", 400);
export const invalidOtp = new AppError("Invalid OTP code.", 400);
export const invalidPassword = new AppError("Invalid email or password.", 401);
export const invalidToken = new AppError("Invalid or expired token.", 401);
export const tooManyLoginAttempts = new AppError("Too many login attempts. Please try again later.", 429);
export const tokenRevoked = new AppError("Refresh token has been revoked or expired.", 401);
