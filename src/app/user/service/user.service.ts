import userRepository, { UserRepository } from "../repository/user.repository";
import followRepository, { FollowRepository } from "../repository/follow.repository";
import postRepository, { PostRepository } from "../../post/repository/post.repository";
import commentRepository, { CommentRepository } from "../../comment/repository/comment.repository";
import notificationService, { NotificationService } from "../../notification/service/notification.service";
import { NotificationTargetModel, NotificationType } from "../../notification/enum/notification.enum";
import { assertCanViewUserContent } from "../utils/privacy";
import { AppError } from "../../../lib/error/error";
import { userNotExist } from "../errors";
import { comparePassword, hashPassword } from "../../auth/utils/hash";
import { UpdateProfileDto, UpdateSettingsDto } from "../dto/user.dto";

export class UserService {
    private readonly userRepository: UserRepository = userRepository;
    private readonly followRepository: FollowRepository = followRepository;
    private readonly postRepository: PostRepository = postRepository;
    private readonly commentRepository: CommentRepository = commentRepository;
    private readonly notificationService: NotificationService = notificationService;

    async getMe(userId: string) {
        const user = await this.userRepository.findById(userId);
        if (!user) throw userNotExist;

        return {
            id: user._id,
            userName: user.userName,
            email: user.email,
            phoneNumber: user.phoneNumber,
            gender: user.gender,
            provider: user.provider,
            bio: user.bio,
            avatar: user.avatar,
            isVerified: user.isVerified,
            twoStepVerification: user.twoStepVerification,
            isPrivate: user.isPrivate,
            followersCount: user.followersCount,
            followingCount: user.followingCount,
            createdAt: user.createdAt,
        };
    }

    async getProfile(targetUserId: string, viewerId?: string) {
        const targetUser = await this.userRepository.findById(targetUserId);
        if (!targetUser) throw userNotExist;

        const isOwner = viewerId && viewerId.toString() === targetUserId.toString();
        let isFollowing = false;

        if (viewerId && !isOwner) {
            isFollowing = await this.followRepository.isFollowing(viewerId, targetUserId);
        }

        // Privacy control: If profile is private and viewer is neither owner nor follower
        if (targetUser.isPrivate && !isOwner && !isFollowing) {
            return {
                id: targetUser._id,
                userName: targetUser.userName,
                avatar: targetUser.avatar,
                bio: targetUser.bio,
                isPrivate: true,
                followersCount: targetUser.followersCount,
                followingCount: targetUser.followingCount,
                isFollowing: false,
                isOwner: false,
                restricted: true,
            };
        }

        return {
            id: targetUser._id,
            userName: targetUser.userName,
            email: isOwner ? targetUser.email : undefined,
            phoneNumber: isOwner ? targetUser.phoneNumber : undefined,
            gender: targetUser.gender,
            bio: targetUser.bio,
            avatar: targetUser.avatar,
            isPrivate: targetUser.isPrivate,
            followersCount: targetUser.followersCount,
            followingCount: targetUser.followingCount,
            isFollowing,
            isOwner: !!isOwner,
            restricted: false,
            createdAt: targetUser.createdAt,
        };
    }

    async updateProfile(userId: string, data: UpdateProfileDto) {
        if (data.userName) {
            const existing = await this.userRepository.getOne({
                userName: data.userName,
                _id: { $ne: userId } as any,
                isDeleted: false,
            });
            if (existing) {
                throw new AppError("Username is already taken", 409);
            }
        }

        const updated = await this.userRepository.updateById(userId, data);
        if (!updated) throw userNotExist;

        return {
            id: updated._id,
            userName: updated.userName,
            email: updated.email,
            phoneNumber: updated.phoneNumber,
            gender: updated.gender,
            bio: updated.bio,
            avatar: updated.avatar,
            isPrivate: updated.isPrivate,
            followersCount: updated.followersCount,
            followingCount: updated.followingCount,
        };
    }

    async changePassword(userId: string, oldPassword: string, newPassword: string) {
        const user = await this.userRepository.findById(userId);
        if (!user || !user.password) throw userNotExist;

        const isMatch = await comparePassword(oldPassword, user.password);
        if (!isMatch) {
            throw new AppError("Current password is incorrect", 400);
        }

        const hashedPassword = await hashPassword(newPassword);
        await this.userRepository.updateById(userId, { password: hashedPassword });

        return { message: "Password updated successfully" };
    }

    async updateSettings(userId: string, settings: UpdateSettingsDto) {
        const updated = await this.userRepository.updateById(userId, settings);
        if (!updated) throw userNotExist;

        return {
            isPrivate: updated.isPrivate,
            twoStepVerification: updated.twoStepVerification,
        };
    }

    async followUser(followerId: string, targetUserId: string) {
        if (followerId.toString() === targetUserId.toString()) {
            throw new AppError("You cannot follow yourself", 400);
        }

        const targetUser = await this.userRepository.findById(targetUserId);
        if (!targetUser) throw userNotExist;

        const alreadyFollowing = await this.followRepository.isFollowing(followerId, targetUserId);
        if (alreadyFollowing) {
            return { message: "Already following this user", isFollowing: true };
        }

        await this.followRepository.createFollow(followerId, targetUserId);
        await Promise.all([
            this.userRepository.incrementCounts(followerId, { followingCount: 1 }),
            this.userRepository.incrementCounts(targetUserId, { followersCount: 1 }),
        ]);

        await this.notificationService.safeNotify({
            recipient_id: targetUserId,
            sender_id: followerId,
            type: NotificationType.FOLLOW,
            target_id: followerId,
            target_model: NotificationTargetModel.USER,
            message: "started following you",
        });

        return { message: "Followed successfully", isFollowing: true };
    }

    async unfollowUser(followerId: string, targetUserId: string) {
        if (followerId.toString() === targetUserId.toString()) {
            throw new AppError("You cannot unfollow yourself", 400);
        }

        const targetUser = await this.userRepository.findById(targetUserId);
        if (!targetUser) throw userNotExist;

        const alreadyFollowing = await this.followRepository.isFollowing(followerId, targetUserId);
        if (!alreadyFollowing) {
            return { message: "You are not following this user", isFollowing: false };
        }

        const deleted = await this.followRepository.deleteFollow(followerId, targetUserId);
        if (!deleted) {
            return { message: "You are not following this user", isFollowing: false };
        }

        await Promise.all([
            this.userRepository.incrementCounts(followerId, { followingCount: -1 }),
            this.userRepository.incrementCounts(targetUserId, { followersCount: -1 }),
        ]);

        return { message: "Unfollowed successfully", isFollowing: false };
    }

    async getFollowers(targetUserId: string, viewerId?: string, page: number = 1, limit: number = 20) {
        await assertCanViewUserContent(targetUserId, viewerId);

        const skip = (page - 1) * limit;
        const { followers, total } = await this.followRepository.getFollowers(targetUserId, skip, limit);
        return {
            followers,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async getFollowing(targetUserId: string, viewerId?: string, page: number = 1, limit: number = 20) {
        await assertCanViewUserContent(targetUserId, viewerId);

        const skip = (page - 1) * limit;
        const { following, total } = await this.followRepository.getFollowing(targetUserId, skip, limit);
        return {
            following,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async searchUsers(query: string, currentUserId?: string, page: number = 1, limit: number = 20) {
        const skip = (page - 1) * limit;
        const users = await this.userRepository.searchUsers(query, currentUserId, skip, limit);
        return users;
    }

    async getSuggestions(currentUserId: string, limit: number = 10) {
        const followingIds = await this.followRepository.getFollowingIds(currentUserId);
        const excludeIds = [...followingIds, currentUserId as any];
        const suggestions = await this.userRepository.getSuggestions(excludeIds, limit);
        return suggestions;
    }

    async deleteAccount(userId: string) {
        const user = await this.userRepository.findById(userId);
        if (!user) throw userNotExist;

        await Promise.all([
            this.userRepository.updateById(userId, { isDeleted: true }),
            this.postRepository.softDeleteByUserId(userId),
            this.commentRepository.softDeleteByUserId(userId),
        ]);
        return { message: "Account deleted successfully" };
    }
}

export default new UserService();
