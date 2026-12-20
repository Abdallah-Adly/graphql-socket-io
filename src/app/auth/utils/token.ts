import jwt from "jsonwebtoken";
import { toSeconds } from "../../../pkg/utils/time";
import { env } from "../../../lib/config/env";
import { TUserPayload } from "../../../lib/interface/userPayload.interface";

export function generateAccessToken(payload: { id: string; email: string; userName: string }): string {
    return jwt.sign(
        payload,
        env.jwt.secret,
        { expiresIn: toSeconds(1, "hours") }
    );
}

export function generateRefreshToken(payload: { id: string; email: string; userName: string; jti: string }): string {
    return jwt.sign(
        payload,
        env.jwt.secret,
        { expiresIn: toSeconds(7 * 24, "hours") }
    );
}

export function verifyToken<T = TUserPayload>(token: string): T {
    return jwt.verify(token, env.jwt.secret) as T;
}
