import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const postIdParamSchema = z.object({
    id: z.string().regex(objectIdRegex, "Invalid post ID format"),
});

export const postUserIdParamSchema = z.object({
    userId: z.string().regex(objectIdRegex, "Invalid user ID format"),
});

export const createPostSchema = z.object({
    content: z
        .string()
        .trim()
        .min(1, "Post content cannot be empty")
        .max(2000, "Post content cannot exceed 2000 characters"),
    allowsComments: z.boolean().optional(),
});

export type CreatePostDto = z.infer<typeof createPostSchema>;

export const updatePostSchema = z
    .object({
        content: z
            .string()
            .trim()
            .min(1, "Post content cannot be empty")
            .max(2000, "Post content cannot exceed 2000 characters")
            .optional(),
        allowsComments: z.boolean().optional(),
    })
    .refine(
        (data) => data.content !== undefined || data.allowsComments !== undefined,
        { message: "At least one field must be provided for update" }
    );

export type UpdatePostDto = z.infer<typeof updatePostSchema>;

export const postPaginationQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
});

export type PostPaginationQueryDto = z.infer<typeof postPaginationQuerySchema>;

