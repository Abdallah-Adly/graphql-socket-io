import { z } from "zod";
import { NotificationType } from "../enum/notification.enum";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const notificationIdParamSchema = z.object({
    id: z.string().regex(objectIdRegex, "Invalid notification ID format"),
});

export const notificationQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(20),
    is_read: z
        .enum(["true", "false"])
        .transform((val) => val === "true")
        .optional(),
    is_seen: z
        .enum(["true", "false"])
        .transform((val) => val === "true")
        .optional(),
    type: z.nativeEnum(NotificationType).optional(),
});

export type NotificationQueryDto = z.infer<typeof notificationQuerySchema>;

