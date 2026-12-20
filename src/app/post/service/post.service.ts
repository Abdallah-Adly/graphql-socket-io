import { Types } from "mongoose";
import postRepository, { PostRepository } from "../repository/post.repository";
import commentRepository, { CommentRepository } from "../../comment/repository/comment.repository";
import followRepository, { FollowRepository } from "../../user/repository/follow.repository";
import userRepository, { UserRepository } from "../../user/repository/user.repository";
import notificationService, { NotificationService } from "../../notification/service/notification.service";
import { assertCanViewUserContent } from "../../user/utils/privacy";
import { CreatePostDto, UpdatePostDto } from "../dto/post.dto";
import { postForbidden, postNotFound } from "../errors";

export class PostService {
    private readonly postRepository: PostRepository = postRepository;
    private readonly commentRepository: CommentRepository = commentRepository;
    private readonly followRepository: FollowRepository = followRepository;
    private readonly userRepository: UserRepository = userRepository;
    private readonly notificationService: NotificationService = notificationService;

    private buildPagination(page: number, limit: number, total: number) {
        return {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        };
    }

    async createPost(userId: string, data: CreatePostDto) {
        const created = await this.postRepository.create({
            content: data.content,
            allowsComments: data.allowsComments ?? true,
            userId: new Types.ObjectId(userId),
        });

        return this.postRepository.findActiveByIdPopulated(created._id);
    }

    async getMyPosts(userId: string, page: number = 1, limit: number = 20) {
        const skip = (page - 1) * limit;
        const { posts, total } = await this.postRepository.findUserPosts(userId, skip, limit);

        return {
            posts,
            pagination: this.buildPagination(page, limit, total),
        };
    }

    async getUserPosts(
        targetUserId: string,
        viewerId?: string,
        page: number = 1,
        limit: number = 20
    ) {
        await assertCanViewUserContent(targetUserId, viewerId);

        const skip = (page - 1) * limit;
        const { posts, total } = await this.postRepository.findUserPosts(targetUserId, skip, limit);

        return {
            posts,
            pagination: this.buildPagination(page, limit, total),
        };
    }

    async getHomeFeed(userId: string, page: number = 1, limit: number = 20) {
        const skip = (page - 1) * limit;
        const followingIds = await this.followRepository.getFollowingIds(userId);
        const candidateIds = [...followingIds, new Types.ObjectId(userId)];
        const activeAuthorIds = await this.userRepository.filterActiveUserIds(candidateIds);

        const { posts, total } = await this.postRepository.findPostsByAuthorIds(
            activeAuthorIds,
            skip,
            limit
        );

        return {
            posts,
            pagination: this.buildPagination(page, limit, total),
        };
    }

    async getExploreFeed(viewerId?: string, page: number = 1, limit: number = 20) {
        const skip = (page - 1) * limit;
        let allowedPrivateIds: Types.ObjectId[] = [];

        if (viewerId) {
            const followingIds = await this.followRepository.getFollowingIds(viewerId);
            allowedPrivateIds = [...followingIds, new Types.ObjectId(viewerId)];
        }

        const { posts, total } = await this.postRepository.findExplorePosts(
            allowedPrivateIds,
            skip,
            limit
        );

        return {
            posts,
            pagination: this.buildPagination(page, limit, total),
        };
    }

    async getSinglePost(postId: string, viewerId?: string) {
        const post = await this.postRepository.findActiveByIdPopulated(postId);
        if (!post) throw postNotFound;

        const authorId =
            (post.userId as any)?._id?.toString() ?? post.userId.toString();
        await assertCanViewUserContent(authorId, viewerId);

        return post;
    }

    async updatePost(postId: string, userId: string, data: UpdatePostDto) {
        const post = await this.postRepository.findActiveById(postId);
        if (!post) throw postNotFound;

        if (post.userId.toString() !== userId.toString()) {
            throw postForbidden;
        }

        const updated = await this.postRepository.updateActiveById(postId, data);
        if (!updated) throw postNotFound;

        return updated;
    }

    async deletePost(postId: string, userId: string) {
        const post = await this.postRepository.findActiveById(postId);
        if (!post) throw postNotFound;

        if (post.userId.toString() !== userId.toString()) {
            throw postForbidden;
        }

        const commentIds = await this.commentRepository.findActiveIdsByPostId(postId);
        await this.postRepository.softDeleteById(postId);
        await this.commentRepository.softDeleteByPostId(postId);
        if (commentIds.length > 0) {
            await this.notificationService.safeDeleteByCommentIds(commentIds);
        }

        return { message: "Post deleted successfully" };
    }
}

export default new PostService();

