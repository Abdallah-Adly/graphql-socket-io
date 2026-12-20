import { AppError } from "../../lib/error/error";

export const postNotFound = new AppError("Post not found", 404);
export const postForbidden = new AppError("You are not authorized to perform this action on this post", 403);
export const postPrivateForbidden = new AppError("This post belongs to a private account", 403);

