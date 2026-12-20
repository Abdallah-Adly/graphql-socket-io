import { AppError } from "../../lib/error/error";

export const receiverNotFound = new AppError("Recipient user not found", 404);
export const cannotMessageSelf = new AppError("You cannot send a message to yourself", 400);
export const messageNotFound = new AppError("Message not found", 404);
export const messageForbidden = new AppError(
    "You are not authorized to access this message",
    403
);
