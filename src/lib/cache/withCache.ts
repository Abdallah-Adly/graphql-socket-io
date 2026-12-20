import { cacheProvider } from "./init";
import { NextFunction, Request, Response } from "express";

export function withCache(ttl = 3600) {
    return async (req: Request, res: Response, next: NextFunction) => {
        const scope = req.user?.id || "anon";
        const key = `${scope}:${req.method}:${req.originalUrl}`;

        try {
            const cached = await cacheProvider.get(key);
            if (cached) {
                res.setHeader("X-Cache", "HIT");
                return res.json(JSON.parse(cached));
            }
        } catch (err: any) {
            console.warn(`[Cache Warning] Failed to read cache key ${key}: ${err.message}`);
        }

        const originalJson = res.json.bind(res);
        res.json = (body) => {
            if (res.statusCode >= 200 && res.statusCode < 300) {
                cacheProvider
                    .set(key, JSON.stringify(body), ttl)
                    .catch((err: any) =>
                        console.warn(`[Cache Warning] Failed to write cache key ${key}: ${err.message}`)
                    );
                res.setHeader("X-Cache", "MISS");
            }
            return originalJson(body);
        };
        next();
    };
}