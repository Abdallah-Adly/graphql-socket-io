import mongoose from "mongoose";
import { createApp } from "./app";
import http from "node:http";
import { connectDB } from "./lib/db/connection";
import { env } from "./lib/config/env";
import { initSocketServer, getIO } from "./lib/socket/init";
import { getApolloServer } from "./lib/graphql/init";

let server: http.Server | null = null;

async function startServer() {
    await connectDB();
    const app = await createApp();
    server = http.createServer(app);
    initSocketServer(server);

    server.listen(env.port, () => {
        console.log(`Server is running on port ${env.port}`);
        console.log(`GraphQL endpoint ready at http://localhost:${env.port}/graphql`);
    });
}

startServer();

async function shutdown() {
    console.log("Shutting down server...");
    const io = getIO();
    if (io) {
        io.close();
    }
    const apollo = getApolloServer();
    if (apollo) {
        await apollo.stop();
    }
    await mongoose.disconnect();
    server?.close();
    process.exit(0);
}

process.on("SIGINT", () => {
    shutdown();
});

process.on("SIGTERM", () => {
    shutdown();
});
