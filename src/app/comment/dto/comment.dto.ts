import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const commentIdParamSchema = z.object({
    id: z.string().regex(objectIdRegex, "Invalid comment ID format"),
});

export const commentPostIdParamSchema = z.object({
    postId: z.string().regex(objectIdRegex, "Invalid post ID format"),
});

export const createCommentSchema = z.object({
    content: z
        .string()
        .trim()
        .min(1, "Comment content cannot be empty")
        .max(1000, "Comment content cannot exceed 1000 characters"),
    parentId: z
        .string()
        .regex(objectIdRegex, "Invalid parent comment ID format")
        .optional(),
});

export type CreateCommentDto = z.infer<typeof createCommentSchema>;

export const updateCommentSchema = z.object({
    content: z
        .string()
        .trim()
        .min(1, "Comment content cannot be empty")
        .max(1000, "Comment content cannot exceed 1000 characters"),
});

export type UpdateCommentDto = z.infer<typeof updateCommentSchema>;

export const commentPaginationQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
});

export type CommentPaginationQueryDto = z.infer<typeof commentPaginationQuerySchema>;

