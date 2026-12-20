import { AppError } from "./error";
import { NextFunction, Response, Request } from "express";
import { ZodError } from "zod";

export function globalErrorHandler(
    err: any,
    _req: Request,
    res: Response,
    _next: NextFunction
) {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
    }

    if (err instanceof ZodError) {
        const details = err.issues
            .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
            .join(', ');
        return res.status(400).json({
            success: false,
            message: `Validation error: ${details}`,
        });
    }

    // Mongoose invalid ObjectId / type cast error
    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: `Invalid ${err.path || "identifier"}: ${err.value}`,
        });
    }

    // Mongoose schema validation error
    if (err.name === "ValidationError" && err.errors) {
        const details = Object.values(err.errors)
            .map((e: any) => e.message)
            .join(", ");
        return res.status(400).json({
            success: false,
            message: `Validation error: ${details}`,
        });
    }

    // Malformed JSON payload from express.json()
    if (err instanceof SyntaxError && (err as any).status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON payload",
        });
    }

    // Mongo duplicate key error (code 11000)
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0] || 'field';
        return res.status(409).json({
            success: false,
            message: `${field} already exists`,
        });
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            message: 'Invalid token',
        });
    }
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            success: false,
            message: 'Token has expired',
        });
    }

    console.error('Unhandled Error:', err);

    res.status(500).json({
        success: false,
        message: err.message || "Something went wrong",
    });
}
