import { Router } from "express";
import notificationController from "./controller/notification.controller";
import { guard } from "../../lib/auth/guard";
import { validate } from "../../lib/middleware/validation.middleware";
import {
    notificationIdParamSchema,
    notificationQuerySchema,
} from "./dto/notification.dto";

export const notificationRouter = Router();

notificationRouter.get(
    "/",
    guard,
    validate({ query: notificationQuerySchema }),
    notificationController.getNotifications
);
notificationRouter.get("/unread-count", guard, notificationController.getUnreadCount);
notificationRouter.get("/unseen-count", guard, notificationController.getUnreadCount);
notificationRouter.patch("/read-all", guard, notificationController.markAllAsRead);
notificationRouter.patch("/seen-all", guard, notificationController.markAllAsRead);
notificationRouter.patch(
    "/:id/read",
    guard,
    validate({ params: notificationIdParamSchema }),
    notificationController.markAsRead
);
notificationRouter.patch(
    "/:id/seen",
    guard,
    validate({ params: notificationIdParamSchema }),
    notificationController.markAsRead
);
notificationRouter.delete(
    "/:id",
    guard,
    validate({ params: notificationIdParamSchema }),
    notificationController.deleteNotification
);

