import { AppError } from "../../lib/error/error";

export const notificationNotFound = new AppError("Notification not found", 404);
export const notificationForbidden = new AppError(
    "You are not authorized to modify this notification",
    403
);

