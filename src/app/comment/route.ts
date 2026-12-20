import { Router } from "express";
import commentController from "./controller/comment.controller";
import { guard, optionalGuard } from "../../lib/auth/guard";
import { validate } from "../../lib/middleware/validation.middleware";
import {
    commentIdParamSchema,
    commentPaginationQuerySchema,
    commentPostIdParamSchema,
    createCommentSchema,
    updateCommentSchema,
} from "./dto/comment.dto";

export const commentRouter = Router();

// Create comment on a post & retrieve all comments of a post
commentRouter.post(
    "/:postId",
    guard,
    validate({ params: commentPostIdParamSchema, body: createCommentSchema }),
    commentController.createComment
);
commentRouter.get(
    "/post/:postId",
    optionalGuard,
    validate({ params: commentPostIdParamSchema, query: commentPaginationQuerySchema }),
    commentController.getPostComments
);

// Replies of a specific comment
commentRouter.get(
    "/:id/replies",
    optionalGuard,
    validate({ params: commentIdParamSchema, query: commentPaginationQuerySchema }),
    commentController.getCommentReplies
);

// Single comment CRUD
commentRouter.get(
    "/:id",
    optionalGuard,
    validate({ params: commentIdParamSchema }),
    commentController.getSingleComment
);
commentRouter.patch(
    "/:id",
    guard,
    validate({ params: commentIdParamSchema, body: updateCommentSchema }),
    commentController.updateComment
);
commentRouter.delete(
    "/:id",
    guard,
    validate({ params: commentIdParamSchema }),
    commentController.deleteComment
);

