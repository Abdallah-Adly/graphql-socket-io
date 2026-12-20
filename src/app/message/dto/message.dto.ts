import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const messageUserIdParamSchema = z.object({
    userId: z.string().regex(objectIdRegex, "Invalid user ID format"),
});

export const sendMessageSchema = z.object({
    receiverId: z.string().regex(objectIdRegex, "Invalid receiver ID format"),
    content: z
        .string()
        .trim()
        .min(1, "Message content cannot be empty")
        .max(2000, "Message content cannot exceed 2000 characters"),
});

export type SendMessageDto = z.infer<typeof sendMessageSchema>;

export const typingEventSchema = z.object({
    receiverId: z.string().regex(objectIdRegex, "Invalid receiver ID format"),
    isTyping: z.boolean().optional().default(true),
});

export type TypingEventDto = z.infer<typeof typingEventSchema>;

export const messagePaginationQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(30),
});

export type MessagePaginationQueryDto = z.infer<typeof messagePaginationQuerySchema>;
