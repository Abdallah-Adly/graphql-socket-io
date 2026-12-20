import { Types } from "mongoose";
import { AbstractRepository } from "../../../lib/db/abstract.repository";
import { IPost, Post } from "../model/post.model";
import { UpdatePostDto } from "../dto/post.dto";

export class PostRepository extends AbstractRepository<IPost> {
    constructor() {
        super(Post);
    }

    async findActiveById(id: string | Types.ObjectId) {
        return Post.findOne({ _id: id, isDeleted: false });
    }

    async findActiveByIdPopulated(id: string | Types.ObjectId) {
        return Post.findOne({ _id: id, isDeleted: false })
            .populate("userId", "userName email avatar")
            .lean();
    }

    async findUserPosts(userId: string | Types.ObjectId, skip: number = 0, limit: number = 20) {
        return this.findPostsByAuthorIds([userId], skip, limit);
    }

    async findPostsByAuthorIds(
        authorIds: (string | Types.ObjectId)[],
        skip: number = 0,
        limit: number = 20
    ) {
        if (authorIds.length === 0) {
            return { posts: [], total: 0 };
        }

        const objectIds = authorIds.map((id) => new Types.ObjectId(id as string));
        const filter = {
            userId: { $in: objectIds },
            isDeleted: false,
        };

        const [posts, total] = await Promise.all([
            Post.find(filter)
                .populate("userId", "userName email avatar")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Post.countDocuments(filter),
        ]);

        return { posts, total };
    }

    async findExplorePosts(
        allowedPrivateAuthorIds: Types.ObjectId[] = [],
        skip: number = 0,
        limit: number = 20
    ) {
        const visibilityOr: Record<string, any>[] = [{ "author.isPrivate": false }];
        if (allowedPrivateAuthorIds.length > 0) {
            visibilityOr.push({ "author._id": { $in: allowedPrivateAuthorIds } });
        }

        const [result] = await Post.aggregate([
            { $match: { isDeleted: false } },
            {
                $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    as: "author",
                },
            },
            { $unwind: "$author" },
            {
                $match: {
                    "author.isDeleted": false,
                    $or: visibilityOr,
                },
            },
            { $sort: { createdAt: -1 } },
            {
                $facet: {
                    posts: [
                        { $skip: skip },
                        { $limit: limit },
                        {
                            $project: {
                                _id: 1,
                                content: 1,
                                commentsCount: 1,
                                reactionsCount: 1,
                                allowsComments: 1,
                                isDeleted: 1,
                                createdAt: 1,
                                updatedAt: 1,
                                userId: {
                                    _id: "$author._id",
                                    userName: "$author.userName",
                                    email: "$author.email",
                                    avatar: "$author.avatar",
                                },
                            },
                        },
                    ],
                    totalCount: [{ $count: "count" }],
                },
            },
        ]);

        const posts = result?.posts ?? [];
        const total = result?.totalCount?.[0]?.count ?? 0;
        return { posts, total };
    }

    async softDeleteByUserId(userId: string | Types.ObjectId): Promise<number> {
        const result = await Post.updateMany(
            { userId: new Types.ObjectId(userId as string), isDeleted: false },
            { isDeleted: true }
        );
        return result.modifiedCount ?? 0;
    }

    async updateActiveById(id: string | Types.ObjectId, data: UpdatePostDto) {
        return Post.findOneAndUpdate(
            { _id: id, isDeleted: false },
            data,
            { new: true }
        )
            .populate("userId", "userName email avatar")
            .lean();
    }

    async softDeleteById(id: string | Types.ObjectId) {
        return Post.findOneAndUpdate(
            { _id: id, isDeleted: false },
            { isDeleted: true },
            { new: true }
        );
    }

    async incrementCommentsCount(postId: string | Types.ObjectId, delta: number) {
        if (delta < 0) {
            return Post.findOneAndUpdate(
                { _id: postId, isDeleted: false },
                [
                    {
                        $set: {
                            commentsCount: {
                                $max: [0, { $add: [{ $ifNull: ["$commentsCount", 0] }, delta] }],
                            },
                        },
                    },
                ],
                { new: true, updatePipeline: true }
            );
        }

        return Post.findOneAndUpdate(
            { _id: postId, isDeleted: false },
            { $inc: { commentsCount: delta } },
            { new: true }
        );
    }
}

export default new PostRepository();
