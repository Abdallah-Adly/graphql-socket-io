import type { Request } from "express";
import jwt from "jsonwebtoken";
import { extractToken } from "../auth/guard";
import { env } from "../config/env";
import { TUserPayload } from "../interface/userPayload.interface";

export interface GraphQLContext {
    user?: TUserPayload;
    req: Request;
}

export async function buildGraphQLContext({
    req,
}: {
    req: Request;
}): Promise<GraphQLContext> {
    const token = extractToken(req);
    if (!token) {
        return { req };
    }

    try {
        const decoded = jwt.verify(token, env.jwt.secret) as TUserPayload;
        return { user: decoded, req };
    } catch {
        // Invalid or expired token leaves user undefined; protected resolvers enforce auth
        return { req };
    }
}
