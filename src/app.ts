import express from "express";
import cookieParser from "cookie-parser";
import { router } from "./route";
import { globalErrorHandler } from "./lib/error/error.handler";
import { AppError } from "./lib/error/error";
import { initGraphQL } from "./lib/graphql/init";

export async function createApp() {
    const app = express();
    app.use(express.json());
    app.use(cookieParser());

    app.get("/health", (_req, res) => {
        res.status(200).json({ success: true, status: "ok" });
    });

    app.use("/api", router);

    await initGraphQL(app);

    app.use((req, _res, next) => {
        next(new AppError(`Route ${req.originalUrl} not found`, 404));
    });

    app.use(globalErrorHandler);

    return app;
}
