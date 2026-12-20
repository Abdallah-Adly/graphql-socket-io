import type http from "node:http";
import jwt from "jsonwebtoken";
import { Server as SocketIOServer, Socket } from "socket.io";
import { env } from "../config/env";
import { TUserPayload } from "../interface/userPayload.interface";
import messageService from "../../app/message/service/message.service";
import { sendMessageSchema, typingEventSchema } from "../../app/message/dto/message.dto";

let ioInstance: SocketIOServer | null = null;
const onlineUserSockets = new Map<string, Set<string>>();

export function getIO(): SocketIOServer | null {
    return ioInstance;
}

export function getOnlineUserIds(): string[] {
    return Array.from(onlineUserSockets.keys());
}

export function isUserOnline(userId: string): boolean {
    const sockets = onlineUserSockets.get(userId);
    return Boolean(sockets && sockets.size > 0);
}

function extractSocketToken(socket: Socket): string | null {
    const authToken = socket.handshake.auth?.token;
    if (typeof authToken === "string" && authToken.trim()) {
        return authToken.startsWith("Bearer ")
            ? authToken.slice(7).trim()
            : authToken.trim();
    }

    const authHeader = socket.handshake.headers?.authorization;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
        return authHeader.slice(7).trim();
    }

    const cookieHeader = socket.handshake.headers?.cookie;
    if (typeof cookieHeader === "string") {
        const match = cookieHeader
            .split(";")
            .map((part) => part.trim())
            .find((part) => part.startsWith("access_token="));
        if (match) {
            return decodeURIComponent(match.slice("access_token=".length));
        }
    }

    return null;
}

export function emitNewMessageToUsers(senderId: string, receiverId: string, message: any) {
    if (!ioInstance) return;
    ioInstance.to(`user:${receiverId}`).emit("new_message", message);
    if (senderId.toString() !== receiverId.toString()) {
        ioInstance.to(`user:${senderId}`).emit("new_message", message);
    }
}

export function initSocketServer(httpServer: http.Server): SocketIOServer {
    const io = new SocketIOServer(httpServer, {
        cors: {
            origin: true,
            credentials: true,
        },
    });

    // Socket authentication middleware
    io.use((socket, next) => {
        try {
            const token = extractSocketToken(socket);
            if (!token) {
                return next(new Error("Authentication required. No token provided."));
            }

            const decoded = jwt.verify(token, env.jwt.secret) as TUserPayload;
            if (!decoded?.id) {
                return next(new Error("Invalid token payload."));
            }

            socket.data.userId = decoded.id.toString();
            socket.data.user = decoded;
            next();
        } catch (err: any) {
            if (err.name === "TokenExpiredError") {
                return next(new Error("Token has expired."));
            }
            return next(new Error("Invalid authentication token."));
        }
    });

    io.on("connection", (socket) => {
        const userId: string = socket.data.userId;
        const personalRoom = `user:${userId}`;

        socket.join(personalRoom);

        // Presence tracking (multi-tab safe)
        let userSockets = onlineUserSockets.get(userId);
        const wasOffline = !userSockets || userSockets.size === 0;
        if (!userSockets) {
            userSockets = new Set<string>();
            onlineUserSockets.set(userId, userSockets);
        }
        userSockets.add(socket.id);

        if (wasOffline) {
            socket.broadcast.emit("user_online", { userId });
        }

        // Direct messaging with persistence
        socket.on(
            "send_message",
            async (
                payload: { receiverId?: string; content?: string },
                ack?: (response: { success: boolean; data?: any; message?: string }) => void
            ) => {
                try {
                    const parsed = sendMessageSchema.safeParse(payload);
                    if (!parsed.success) {
                        const message = parsed.error.issues
                            .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
                            .join(", ");
                        ack?.({ success: false, message });
                        socket.emit("message_error", { message });
                        return;
                    }

                    const { receiverId, content } = parsed.data;
                    const savedMessage = await messageService.sendMessage(
                        userId,
                        receiverId,
                        content
                    );

                    // Target strictly receiver and sender personal rooms (never io.emit)
                    emitNewMessageToUsers(userId, receiverId, savedMessage);
                    ack?.({ success: true, data: savedMessage });
                } catch (err: any) {
                    const message = err?.message || "Failed to send message";
                    ack?.({ success: false, message });
                    socket.emit("message_error", { message });
                }
            }
        );

        // Typing indicator forwarded strictly to target user's room
        socket.on("typing", (payload: { receiverId?: string; isTyping?: boolean }) => {
            const parsed = typingEventSchema.safeParse(payload);
            if (!parsed.success) return;

            const { receiverId, isTyping } = parsed.data;
            if (receiverId === userId) return;

            io.to(`user:${receiverId}`).emit("user_typing", {
                userId,
                isTyping,
            });
        });

        socket.on("disconnect", () => {
            const activeSockets = onlineUserSockets.get(userId);
            if (activeSockets) {
                activeSockets.delete(socket.id);
                if (activeSockets.size === 0) {
                    onlineUserSockets.delete(userId);
                    socket.broadcast.emit("user_offline", { userId });
                }
            }
        });
    });

    ioInstance = io;
    return io;
}
