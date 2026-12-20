import { Router } from "express";
import messageController from "./controller/message.controller";
import { guard } from "../../lib/auth/guard";
import { validate } from "../../lib/middleware/validation.middleware";
import {
    messagePaginationQuerySchema,
    messageUserIdParamSchema,
    sendMessageSchema,
} from "./dto/message.dto";

export const messageRouter = Router();

messageRouter.get("/conversations", guard, messageController.getConversations);
messageRouter.get(
    "/history/:userId",
    guard,
    validate({ params: messageUserIdParamSchema, query: messagePaginationQuerySchema }),
    messageController.getConversationHistory
);
messageRouter.post(
    "/",
    guard,
    validate({ body: sendMessageSchema }),
    messageController.sendMessage
);
