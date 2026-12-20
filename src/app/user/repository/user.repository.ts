import { Types } from "mongoose";
import { IUser } from "../interface/user.interface";
import { User } from "../model/user.model";
import { AbstractRepository } from "../../../lib/db/abstract.repository";

export class UserRepository extends AbstractRepository<IUser> {
    constructor() {
        super(User);
    }

    async findByEmail(email: string) {
        return User.findOne({ email: email.toLowerCase(), isDeleted: false });
    }

    async findByEmailIncludeDeleted(email: string) {
        return User.findOne({ email: email.toLowerCase() });
    }

    async findById(id: string | Types.ObjectId) {
        return User.findOne({ _id: id, isDeleted: false });
    }

    async updateById(id: string | Types.ObjectId, data: any) {
        return User.findByIdAndUpdate(id, data, { new: true });
    }

    async filterActiveUserIds(ids: (string | Types.ObjectId)[]): Promise<Types.ObjectId[]> {
        if (ids.length === 0) return [];
        const objectIds = ids.map((id) => new Types.ObjectId(id as string));
        const users = await User.find({
            _id: { $in: objectIds },
            isDeleted: false,
        })
            .select("_id")
            .lean();
        return users.map((u) => u._id);
    }

    async searchUsers(query: string, excludeUserId?: string, skip: number = 0, limit: number = 20) {
        const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const filter: any = {
            isDeleted: false,
            $or: [
                { userName: { $regex: escapedQuery, $options: "i" } },
                { email: { $regex: escapedQuery, $options: "i" } }
            ]
        };

        if (excludeUserId) {
            filter._id = { $ne: new Types.ObjectId(excludeUserId) };
        }

        return User.find(filter)
            .select('userName email avatar bio isPrivate followersCount followingCount')
            .skip(skip)
            .limit(limit)
            .lean();
    }

    async getSuggestions(excludeIds: (string | Types.ObjectId)[], limit: number = 10) {
        return User.find({
            _id: { $nin: excludeIds },
            isDeleted: false
        })
            .sort({ followersCount: -1, createdAt: -1 })
            .limit(limit)
            .select('userName email avatar bio isPrivate followersCount followingCount')
            .lean();
    }

    async incrementCounts(userId: string | Types.ObjectId, counts: { followersCount?: number; followingCount?: number }) {
        const setStage: Record<string, any> = {};
        if (counts.followersCount !== undefined) {
            setStage.followersCount = {
                $max: [0, { $add: [{ $ifNull: ["$followersCount", 0] }, counts.followersCount] }],
            };
        }
        if (counts.followingCount !== undefined) {
            setStage.followingCount = {
                $max: [0, { $add: [{ $ifNull: ["$followingCount", 0] }, counts.followingCount] }],
            };
        }

        if (Object.keys(setStage).length === 0) return null;

        return User.findByIdAndUpdate(
            userId,
            [{ $set: setStage }],
            { new: true, updatePipeline: true }
        );
    }
}

export default new UserRepository();
