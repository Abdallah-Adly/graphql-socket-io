import { Types } from "mongoose";
import { AbstractRepository } from "../../../lib/db/abstract.repository";
import { Follow, IFollow } from "../model/follow.model";

export class FollowRepository extends AbstractRepository<IFollow> {
    constructor() {
        super(Follow);
    }

    async createFollow(followerId: string | Types.ObjectId, followingId: string | Types.ObjectId) {
        return Follow.create({
            followerId: new Types.ObjectId(followerId as string),
            followingId: new Types.ObjectId(followingId as string),
        });
    }

    async deleteFollow(followerId: string | Types.ObjectId, followingId: string | Types.ObjectId) {
        return Follow.findOneAndDelete({
            followerId: new Types.ObjectId(followerId as string),
            followingId: new Types.ObjectId(followingId as string),
        });
    }

    async isFollowing(followerId: string | Types.ObjectId, followingId: string | Types.ObjectId): Promise<boolean> {
        const count = await Follow.countDocuments({
            followerId: new Types.ObjectId(followerId as string),
            followingId: new Types.ObjectId(followingId as string),
        });
        return count > 0;
    }

    async getFollowers(userId: string | Types.ObjectId, skip: number = 0, limit: number = 20) {
        const filter = { followingId: new Types.ObjectId(userId as string) };
        const [followers, total] = await Promise.all([
            Follow.find(filter)
                .populate('followerId', 'userName email avatar bio isPrivate')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Follow.countDocuments(filter),
        ]);
        return { followers, total };
    }

    async getFollowing(userId: string | Types.ObjectId, skip: number = 0, limit: number = 20) {
        const filter = { followerId: new Types.ObjectId(userId as string) };
        const [following, total] = await Promise.all([
            Follow.find(filter)
                .populate('followingId', 'userName email avatar bio isPrivate')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Follow.countDocuments(filter),
        ]);
        return { following, total };
    }

    async getFollowingIds(userId: string | Types.ObjectId): Promise<Types.ObjectId[]> {
        const records = await Follow.find({ followerId: new Types.ObjectId(userId as string) })
            .select('followingId')
            .lean();
        return records.map((r) => r.followingId);
    }
}

export default new FollowRepository();
