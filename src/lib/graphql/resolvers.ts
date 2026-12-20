import userRepository from "../../app/user/repository/user.repository";
import userService from "../../app/user/service/user.service";
import postService from "../../app/post/service/post.service";
import commentRepository from "../../app/comment/repository/comment.repository";
import commentService from "../../app/comment/service/comment.service";
import notificationService from "../../app/notification/service/notification.service";
import messageService from "../../app/message/service/message.service";
import { createPostSchema, updatePostSchema } from "../../app/post/dto/post.dto";
import { createCommentSchema, updateCommentSchema } from "../../app/comment/dto/comment.dto";
import { sendMessageSchema } from "../../app/message/dto/message.dto";
import { searchQuerySchema } from "../../app/user/dto/user.dto";
import { emitNewMessageToUsers } from "../socket/init";
import { GraphQLContext } from "./context";
import { assertObjectId, requireAuth, toGraphQLError } from "./errors";

function normalizePagination(pagination?: { page?: number | null; limit?: number | null }) {
    const page = Math.max(1, Number(pagination?.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(pagination?.limit) || 20));
    return { page, limit };
}

function extractRefId(value: any): string {
    if (!value) return "";
    if (typeof value === "string") return value;
    if (value._id) return value._id.toString();
    if (typeof value.toString === "function") return value.toString();
    return "";
}

function formatDate(value: any): string | null {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

async function resolveUserField(value: any) {
    if (!value) return null;
    if (typeof value === "object" && value.userName) {
        return value;
    }
    const id = extractRefId(value);
    if (!id) return null;
    return userRepository.findById(id);
}

export const resolvers = {
    Query: {
        me: async (_parent: unknown, _args: unknown, context: GraphQLContext) => {
            try {
                const user = requireAuth(context);
                return await userService.getMe(user.id);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        user: async (_parent: unknown, args: { id: string }, context: GraphQLContext) => {
            try {
                assertObjectId(args.id, "user ID");
                return await userService.getProfile(args.id, context.user?.id);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        searchUsers: async (
            _parent: unknown,
            args: { q: string; pagination?: { page?: number; limit?: number } },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                const { page, limit } = normalizePagination(args.pagination);
                const parsed = searchQuerySchema.parse({ q: args.q, page, limit });
                return await userService.searchUsers(
                    parsed.q,
                    user.id,
                    parsed.page,
                    parsed.limit
                );
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        homeFeed: async (
            _parent: unknown,
            args: { pagination?: { page?: number; limit?: number } },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                const { page, limit } = normalizePagination(args.pagination);
                return await postService.getHomeFeed(user.id, page, limit);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        exploreFeed: async (
            _parent: unknown,
            args: { pagination?: { page?: number; limit?: number } },
            context: GraphQLContext
        ) => {
            try {
                const { page, limit } = normalizePagination(args.pagination);
                return await postService.getExploreFeed(context.user?.id, page, limit);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        userPosts: async (
            _parent: unknown,
            args: { userId: string; pagination?: { page?: number; limit?: number } },
            context: GraphQLContext
        ) => {
            try {
                assertObjectId(args.userId, "userId");
                const { page, limit } = normalizePagination(args.pagination);
                return await postService.getUserPosts(
                    args.userId,
                    context.user?.id,
                    page,
                    limit
                );
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        post: async (_parent: unknown, args: { id: string }, context: GraphQLContext) => {
            try {
                assertObjectId(args.id, "post ID");
                return await postService.getSinglePost(args.id, context.user?.id);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        postComments: async (
            _parent: unknown,
            args: { postId: string; pagination?: { page?: number; limit?: number } },
            context: GraphQLContext
        ) => {
            try {
                assertObjectId(args.postId, "postId");
                const { page, limit } = normalizePagination(args.pagination);
                return await commentService.getPostComments(
                    args.postId,
                    context.user?.id,
                    page,
                    limit
                );
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        commentReplies: async (
            _parent: unknown,
            args: { commentId: string; pagination?: { page?: number; limit?: number } },
            context: GraphQLContext
        ) => {
            try {
                assertObjectId(args.commentId, "commentId");
                const { page, limit } = normalizePagination(args.pagination);
                const result = await commentService.getCommentReplies(
                    args.commentId,
                    context.user?.id,
                    page,
                    limit
                );
                return result.replies;
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        notifications: async (
            _parent: unknown,
            args: { filter?: any },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                const { page, limit } = normalizePagination(args.filter);
                return await notificationService.getUserNotifications(user.id, {
                    page,
                    limit,
                    is_read: args.filter?.is_read,
                    is_seen: args.filter?.is_seen,
                    type: args.filter?.type,
                });
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        unreadNotificationsCount: async (
            _parent: unknown,
            _args: unknown,
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                return await notificationService.getUnreadCount(user.id);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        chatHistory: async (
            _parent: unknown,
            args: { userId: string; pagination?: { page?: number; limit?: number } },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                assertObjectId(args.userId, "userId");
                const page = Math.max(1, Number(args.pagination?.page) || 1);
                const limit = Math.min(100, Math.max(1, Number(args.pagination?.limit) || 30));
                return await messageService.getConversationHistory(
                    user.id,
                    args.userId,
                    page,
                    limit
                );
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        conversations: async (_parent: unknown, _args: unknown, context: GraphQLContext) => {
            try {
                const user = requireAuth(context);
                return await messageService.getConversations(user.id);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },
    },

    Mutation: {
        createPost: async (
            _parent: unknown,
            args: { input: { content: string; allowsComments?: boolean } },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                const parsed = createPostSchema.parse(args.input);
                return await postService.createPost(user.id, parsed);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        updatePost: async (
            _parent: unknown,
            args: { id: string; input: { content?: string; allowsComments?: boolean } },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                assertObjectId(args.id, "post ID");
                const parsed = updatePostSchema.parse(args.input);
                return await postService.updatePost(args.id, user.id, parsed);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        deletePost: async (_parent: unknown, args: { id: string }, context: GraphQLContext) => {
            try {
                const user = requireAuth(context);
                assertObjectId(args.id, "post ID");
                const result = await postService.deletePost(args.id, user.id);
                return { success: true, message: result.message };
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        createComment: async (
            _parent: unknown,
            args: { input: { postId: string; content: string; parentId?: string } },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                assertObjectId(args.input.postId, "postId");
                const parsed = createCommentSchema.parse({
                    content: args.input.content,
                    parentId: args.input.parentId,
                });
                return await commentService.createComment(
                    user.id,
                    args.input.postId,
                    parsed
                );
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        updateComment: async (
            _parent: unknown,
            args: { id: string; input: { content: string } },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                assertObjectId(args.id, "comment ID");
                const parsed = updateCommentSchema.parse(args.input);
                return await commentService.updateComment(args.id, user.id, parsed);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        deleteComment: async (_parent: unknown, args: { id: string }, context: GraphQLContext) => {
            try {
                const user = requireAuth(context);
                assertObjectId(args.id, "comment ID");
                const result = await commentService.deleteComment(args.id, user.id);
                return { success: true, message: result.message };
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        markNotificationSeen: async (
            _parent: unknown,
            args: { id: string },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                assertObjectId(args.id, "notification ID");
                return await notificationService.markAsRead(args.id, user.id);
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        markAllNotificationsSeen: async (
            _parent: unknown,
            _args: unknown,
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                const result = await notificationService.markAllAsRead(user.id);
                return {
                    success: true,
                    message: result.message,
                    updatedCount: result.updatedCount,
                };
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        deleteNotification: async (
            _parent: unknown,
            args: { id: string },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                assertObjectId(args.id, "notification ID");
                const result = await notificationService.deleteNotification(args.id, user.id);
                return { success: true, message: result.message };
            } catch (err) {
                throw toGraphQLError(err);
            }
        },

        sendMessage: async (
            _parent: unknown,
            args: { input: { receiverId: string; content: string } },
            context: GraphQLContext
        ) => {
            try {
                const user = requireAuth(context);
                const parsed = sendMessageSchema.parse(args.input);
                const saved = await messageService.sendMessage(
                    user.id,
                    parsed.receiverId,
                    parsed.content
                );
                emitNewMessageToUsers(user.id, parsed.receiverId, saved);
                return saved;
            } catch (err) {
                throw toGraphQLError(err);
            }
        },
    },

    // Field Resolvers
    User: {
        id: (parent: any) => (parent.id ?? parent._id)?.toString(),
        isPrivate: (parent: any) => Boolean(parent.isPrivate),
        followersCount: (parent: any) => parent.followersCount ?? 0,
        followingCount: (parent: any) => parent.followingCount ?? 0,
        createdAt: (parent: any) => formatDate(parent.createdAt),
        posts: async (
            parent: any,
            args: { pagination?: { page?: number; limit?: number } },
            context: GraphQLContext
        ) => {
            try {
                const targetId = (parent.id ?? parent._id)?.toString();
                const { page, limit } = normalizePagination(args.pagination);
                return await postService.getUserPosts(
                    targetId,
                    context.user?.id,
                    page,
                    limit
                );
            } catch (err) {
                throw toGraphQLError(err);
            }
        },
    },

    Post: {
        id: (parent: any) => (parent.id ?? parent._id)?.toString(),
        userId: (parent: any) => extractRefId(parent.userId),
        author: (parent: any) => resolveUserField(parent.userId),
        commentsCount: (parent: any) => parent.commentsCount ?? 0,
        reactionsCount: (parent: any) => parent.reactionsCount ?? 0,
        allowsComments: (parent: any) => parent.allowsComments ?? true,
        createdAt: (parent: any) => formatDate(parent.createdAt),
        updatedAt: (parent: any) => formatDate(parent.updatedAt),
        comments: async (
            parent: any,
            args: { pagination?: { page?: number; limit?: number } }
        ) => {
            const postId = (parent.id ?? parent._id)?.toString();
            const { page, limit } = normalizePagination(args.pagination);
            const skip = (page - 1) * limit;
            const { comments, total } = await commentRepository.findPostComments(
                postId,
                skip,
                limit
            );
            return {
                comments,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages: Math.ceil(total / limit),
                },
            };
        },
    },

    Comment: {
        id: (parent: any) => (parent.id ?? parent._id)?.toString(),
        userId: (parent: any) => extractRefId(parent.userId),
        postId: (parent: any) => extractRefId(parent.postId),
        parentId: (parent: any) => (parent.parentId ? extractRefId(parent.parentId) : null),
        author: (parent: any) => resolveUserField(parent.userId),
        reactionsCount: (parent: any) => parent.reactionsCount ?? 0,
        createdAt: (parent: any) => formatDate(parent.createdAt),
        updatedAt: (parent: any) => formatDate(parent.updatedAt),
        replies: async (parent: any) => {
            if (Array.isArray(parent.replies)) {
                return parent.replies;
            }
            const commentId = (parent.id ?? parent._id)?.toString();
            const { replies } = await commentRepository.findRepliesByParentId(commentId, 0, 50);
            return replies;
        },
    },

    Notification: {
        id: (parent: any) => (parent.id ?? parent._id ?? parent.notification_id)?.toString(),
        notification_id: (parent: any) => (parent.notification_id ?? parent._id)?.toString(),
        recipient_id: (parent: any) => extractRefId(parent.recipient_id),
        sender_id: (parent: any) => extractRefId(parent.sender_id),
        sender: (parent: any) => resolveUserField(parent.sender_id),
        target_id: (parent: any) => (parent.target_id ? extractRefId(parent.target_id) : null),
        source_comment_id: (parent: any) =>
            parent.source_comment_id ? extractRefId(parent.source_comment_id) : null,
        is_read: (parent: any) => Boolean(parent.is_read),
        is_seen: (parent: any) => Boolean(parent.is_seen ?? parent.is_read),
        created_at: (parent: any) => formatDate(parent.created_at),
        updated_at: (parent: any) => formatDate(parent.updated_at),
    },

    Message: {
        id: (parent: any) => (parent.id ?? parent._id)?.toString(),
        senderId: (parent: any) => extractRefId(parent.senderId),
        receiverId: (parent: any) => extractRefId(parent.receiverId),
        sender: (parent: any) => resolveUserField(parent.senderId),
        receiver: (parent: any) => resolveUserField(parent.receiverId),
        isRead: (parent: any) => Boolean(parent.isRead),
        createdAt: (parent: any) => formatDate(parent.createdAt),
        updatedAt: (parent: any) => formatDate(parent.updatedAt),
    },
};
