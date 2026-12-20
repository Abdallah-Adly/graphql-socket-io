import { Types } from "mongoose";
import commentRepository, { CommentRepository } from "../repository/comment.repository";
import postRepository, { PostRepository } from "../../post/repository/post.repository";
import notificationService, { NotificationService } from "../../notification/service/notification.service";
import { NotificationTargetModel, NotificationType } from "../../notification/enum/notification.enum";
import { assertCanViewUserContent } from "../../user/utils/privacy";
import { postNotFound } from "../../post/errors";
import { CreateCommentDto, UpdateCommentDto } from "../dto/comment.dto";
import {
    commentForbidden,
    commentNotFound,
    commentsDisabled,
    parentCommentNotFound,
} from "../errors";

export class CommentService {
    private readonly commentRepository: CommentRepository = commentRepository;
    private readonly postRepository: PostRepository = postRepository;
    private readonly notificationService: NotificationService = notificationService;

    async createComment(userId: string, postId: string, data: CreateCommentDto) {
        const post = await this.postRepository.findActiveById(postId);
        if (!post) throw postNotFound;

        await assertCanViewUserContent(post.userId.toString(), userId);

        if (!post.allowsComments) {
            throw commentsDisabled;
        }

        let parentComment: any = null;
        if (data.parentId) {
            parentComment = await this.commentRepository.findActiveById(data.parentId);
            if (!parentComment || parentComment.postId.toString() !== postId.toString()) {
                throw parentCommentNotFound;
            }
        }

        const created = await this.commentRepository.create({
            content: data.content,
            userId: new Types.ObjectId(userId),
            postId: new Types.ObjectId(postId),
            parentId: data.parentId ? new Types.ObjectId(data.parentId) : null,
        });

        await this.postRepository.incrementCommentsCount(postId, 1);

        // Notify post owner about the new comment
        await this.notificationService.safeNotify({
            recipient_id: post.userId,
            sender_id: userId,
            type: NotificationType.COMMENT,
            target_id: post._id!,
            target_model: NotificationTargetModel.POST,
            source_comment_id: created._id,
            message: "commented on your post",
        });

        // Notify parent comment owner if this is a reply to someone else's comment
        if (
            parentComment &&
            parentComment.userId.toString() !== post.userId.toString()
        ) {
            await this.notificationService.safeNotify({
                recipient_id: parentComment.userId,
                sender_id: userId,
                type: NotificationType.REPLY,
                target_id: created._id,
                target_model: NotificationTargetModel.COMMENT,
                source_comment_id: created._id,
                message: "replied to your comment",
            });
        }

        return this.commentRepository.findActiveByIdPopulated(created._id);
    }

    async getPostComments(
        postId: string,
        viewerId?: string,
        page: number = 1,
        limit: number = 20
    ) {
        const post = await this.postRepository.findActiveById(postId);
        if (!post) throw postNotFound;

        await assertCanViewUserContent(post.userId.toString(), viewerId);

        const skip = (page - 1) * limit;
        const { comments, total } = await this.commentRepository.findPostComments(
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
    }

    async getCommentReplies(
        commentId: string,
        viewerId?: string,
        page: number = 1,
        limit: number = 20
    ) {
        const comment = await this.commentRepository.findActiveById(commentId);
        if (!comment) throw commentNotFound;

        const post = await this.postRepository.findActiveById(comment.postId.toString());
        if (!post) throw commentNotFound;

        await assertCanViewUserContent(post.userId.toString(), viewerId);

        const skip = (page - 1) * limit;
        const { replies, total } = await this.commentRepository.findRepliesByParentId(
            commentId,
            skip,
            limit
        );

        return {
            replies,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async getSingleComment(commentId: string, viewerId?: string) {
        const comment = await this.commentRepository.findActiveByIdPopulated(commentId);
        if (!comment) throw commentNotFound;

        const post = await this.postRepository.findActiveById(comment.postId.toString());
        if (!post) throw commentNotFound;

        await assertCanViewUserContent(post.userId.toString(), viewerId);

        return comment;
    }

    async updateComment(commentId: string, userId: string, data: UpdateCommentDto) {
        const comment = await this.commentRepository.findActiveById(commentId);
        if (!comment) throw commentNotFound;

        if (comment.userId.toString() !== userId.toString()) {
            throw commentForbidden;
        }

        const updated = await this.commentRepository.updateActiveById(commentId, data);
        if (!updated) throw commentNotFound;

        return updated;
    }

    async deleteComment(commentId: string, userId: string) {
        const comment = await this.commentRepository.findActiveById(commentId);
        if (!comment) throw commentNotFound;

        const post = await this.postRepository.findActiveById(comment.postId.toString());
        if (!post) throw postNotFound;

        const isCommentOwner = comment.userId.toString() === userId.toString();
        const isPostOwner = post.userId.toString() === userId.toString();

        if (!isCommentOwner && !isPostOwner) {
            throw commentForbidden;
        }

        const { deletedCount, deletedIds } =
            await this.commentRepository.softDeleteWithReplies(commentId);
        if (deletedCount > 0) {
            await Promise.all([
                this.postRepository.incrementCommentsCount(post._id, -deletedCount),
                this.notificationService.safeDeleteByCommentIds(deletedIds),
            ]);
        }

        return { message: "Comment deleted successfully" };
    }
}

export default new CommentService();

