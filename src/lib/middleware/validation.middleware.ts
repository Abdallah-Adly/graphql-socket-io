import { Request, Response, NextFunction } from "express";
import { ZodTypeAny, ZodError } from "zod";
import { AppError } from "../error/error";

interface ValidationSchema {
    body?: ZodTypeAny;
    query?: ZodTypeAny;
    params?: ZodTypeAny;
}

export function validate(schema: ValidationSchema) {
    return async (req: Request, _res: Response, next: NextFunction) => {
        try {
            if (schema.body) {
                req.body = await schema.body.parseAsync(req.body);
            }
            if (schema.query) {
                const parsedQuery = await schema.query.parseAsync(req.query);
                Object.defineProperty(req, "query", {
                    value: parsedQuery,
                    writable: true,
                    enumerable: true,
                    configurable: true,
                });
            }
            if (schema.params) {
                req.params = (await schema.params.parseAsync(req.params)) as any;
            }
            next();
        } catch (error) {
            if (error instanceof ZodError) {
                const details = error.issues
                    .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
                    .join(', ');
                return next(new AppError(`Validation error: ${details}`, 400));
            }
            next(error);
        }
    };
}
