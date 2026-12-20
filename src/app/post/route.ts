import { Router } from "express";
import postController from "./controller/post.controller";
import commentController from "../comment/controller/comment.controller";
import { guard, optionalGuard } from "../../lib/auth/guard";
import { validate } from "../../lib/middleware/validation.middleware";
import {
    createPostSchema,
    postIdParamSchema,
    postPaginationQuerySchema,
    postUserIdParamSchema,
    updatePostSchema,
} from "./dto/post.dto";
import {
    commentPaginationQuerySchema,
    commentPostIdParamSchema,
    createCommentSchema,
} from "../comment/dto/comment.dto";

export const postRouter = Router();

// Feeds
postRouter.get(
    "/feed",
    guard,
    validate({ query: postPaginationQuerySchema }),
    postController.getHomeFeed
);
postRouter.get(
    "/explore",
    optionalGuard,
    validate({ query: postPaginationQuerySchema }),
    postController.getExploreFeed
);
postRouter.get(
    "/user/:userId",
    optionalGuard,
    validate({ params: postUserIdParamSchema, query: postPaginationQuerySchema }),
    postController.getUserPosts
);

// Post CRUD
postRouter.post(
    "/",
    guard,
    validate({ body: createPostSchema }),
    postController.createPost
);
postRouter.get(
    "/",
    guard,
    validate({ query: postPaginationQuerySchema }),
    postController.getMyPosts
);
postRouter.get(
    "/:id",
    optionalGuard,
    validate({ params: postIdParamSchema }),
    postController.getSinglePost
);
postRouter.patch(
    "/:id",
    guard,
    validate({ params: postIdParamSchema, body: updatePostSchema }),
    postController.updatePost
);
postRouter.delete(
    "/:id",
    guard,
    validate({ params: postIdParamSchema }),
    postController.deletePost
);

// Nested Post Comments routes
postRouter.post(
    "/:postId/comments",
    guard,
    validate({ params: commentPostIdParamSchema, body: createCommentSchema }),
    commentController.createComment
);
postRouter.get(
    "/:postId/comments",
    optionalGuard,
    validate({ params: commentPostIdParamSchema, query: commentPaginationQuerySchema }),
    commentController.getPostComments
);

