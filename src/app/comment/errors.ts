import { AppError } from "../../lib/error/error";

export const commentNotFound = new AppError("Comment not found", 404);
export const commentForbidden = new AppError(
    "You are not authorized to perform this action on this comment",
    403
);
export const commentsDisabled = new AppError("Comments are disabled for this post", 403);
export const parentCommentNotFound = new AppError(
    "Parent comment not found on this post",
    404
);

