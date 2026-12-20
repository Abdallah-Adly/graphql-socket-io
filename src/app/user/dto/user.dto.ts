import { z } from "zod";
import { Gender } from "../../auth/enum/enum";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const userIdParamSchema = z.object({
    id: z.string().regex(objectIdRegex, "Invalid user ID format"),
});

export const suggestionsQuerySchema = z.object({
    limit: z.coerce.number().int().positive().max(50).default(10),
});

export const updateProfileSchema = z.object({
    userName: z.string().min(3).max(30).trim().optional(),
    phoneNumber: z.string().trim().optional(),
    gender: z.nativeEnum(Gender).optional(),
    bio: z.string().max(250).trim().optional(),
    avatar: z.string().url().or(z.string()).optional()
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
    oldPassword: z.string().min(6, "Old password must be at least 6 characters"),
    newPassword: z.string().min(6, "New password must be at least 6 characters")
});

export type ChangePasswordDto = z.infer<typeof changePasswordSchema>;

export const updateSettingsSchema = z.object({
    isPrivate: z.boolean().optional(),
    twoStepVerification: z.boolean().optional()
});

export type UpdateSettingsDto = z.infer<typeof updateSettingsSchema>;

export const searchQuerySchema = z.object({
    q: z.string().min(1, "Search query cannot be empty").trim(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20)
});

export type SearchQueryDto = z.infer<typeof searchQuerySchema>;

export const paginationQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20)
});

export type PaginationQueryDto = z.infer<typeof paginationQuerySchema>;
