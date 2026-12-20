import { AppError } from "../error/error";
import { env } from "../config/env";
import jwt from "jsonwebtoken";
import { NextFunction, Response, Request } from "express";
import { TUserPayload } from "../interface/userPayload.interface";

export function extractToken(req: Request): string | null {
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
        return req.headers.authorization.split(" ")[1];
    }
    if (req.cookies && req.cookies.access_token) {
        return req.cookies.access_token;
    }
    return null;
}

export function guard(req: Request, _res: Response, next: NextFunction) {
    try {
        const token = extractToken(req);
        if (!token) {
            throw new AppError("Authentication required. No token provided", 401);
        }

        const decoded = jwt.verify(token, env.jwt.secret) as TUserPayload;
        req.user = decoded;
        next();
    } catch (err: any) {
        if (err.name === "TokenExpiredError") {
            return next(new AppError("Token has expired", 401));
        }
        if (err.name === "JsonWebTokenError") {
            return next(new AppError("Invalid token", 401));
        }
        next(err);
    }
}

export function optionalGuard(req: Request, _res: Response, next: NextFunction) {
    try {
        const token = extractToken(req);
        if (token) {
            const decoded = jwt.verify(token, env.jwt.secret) as TUserPayload;
            req.user = decoded;
        }
        next();
    } catch {
        // If token invalid in optional guard, simply continue as unauthenticated
        next();
    }
}
