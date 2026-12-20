import { Types } from "mongoose";
import { AbstractRepository } from "../../../lib/db/abstract.repository";
import { Comment, IComment } from "../model/comment.model";
import { UpdateCommentDto } from "../dto/comment.dto";

export class CommentRepository extends AbstractRepository<IComment> {
    constructor() {
        super(Comment);
    }

    async findActiveById(id: string | Types.ObjectId) {
        return Comment.findOne({ _id: id, isDeleted: false });
    }

    async findActiveByIdPopulated(id: string | Types.ObjectId) {
        return Comment.findOne({ _id: id, isDeleted: false })
            .populate("userId", "userName email avatar")
            .lean();
    }

    async findPostComments(postId: string | Types.ObjectId, skip: number = 0, limit: number = 20) {
        const filter = {
            postId: new Types.ObjectId(postId as string),
            parentId: null,
            isDeleted: false,
        };

        const [mainComments, total] = await Promise.all([
            Comment.find(filter)
                .populate("userId", "userName email avatar")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Comment.countDocuments(filter),
        ]);

        const comments = await this.attachNestedReplies(mainComments);
        return { comments, total };
    }

    async findRepliesByParentId(
        parentId: string | Types.ObjectId,
        skip: number = 0,
        limit: number = 20
    ) {
        const filter = {
            parentId: new Types.ObjectId(parentId as string),
            isDeleted: false,
        };

        const [replies, total] = await Promise.all([
            Comment.find(filter)
                .populate("userId", "userName email avatar")
                .sort({ createdAt: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Comment.countDocuments(filter),
        ]);

        const nested = await this.attachNestedReplies(replies);
        return { replies: nested, total };
    }

    private async attachNestedReplies(comments: any[]): Promise<any[]> {
        if (comments.length === 0) return [];

        const nodesById = new Map<string, any>();
        const roots = comments.map((comment) => {
            const node = { ...comment, replies: [] as any[] };
            nodesById.set(comment._id.toString(), node);
            return node;
        });

        let frontierIds = comments.map((c) => new Types.ObjectId(c._id));

        while (frontierIds.length > 0) {
            const children = await Comment.find({
                parentId: { $in: frontierIds },
                isDeleted: false,
            })
                .populate("userId", "userName email avatar")
                .sort({ createdAt: 1 })
                .lean();

            const nextFrontier: Types.ObjectId[] = [];
            for (const child of children) {
                const childId = child._id.toString();
                if (nodesById.has(childId)) continue;

                const childNode = { ...child, replies: [] as any[] };
                nodesById.set(childId, childNode);

                const parentNode = child.parentId
                    ? nodesById.get(child.parentId.toString())
                    : undefined;
                if (parentNode) {
                    parentNode.replies.push(childNode);
                }

                nextFrontier.push(new Types.ObjectId(child._id));
            }
            frontierIds = nextFrontier;
        }

        return roots;
    }

    async updateActiveById(id: string | Types.ObjectId, data: UpdateCommentDto) {
        return Comment.findOneAndUpdate(
            { _id: id, isDeleted: false },
            data,
            { new: true }
        )
            .populate("userId", "userName email avatar")
            .lean();
    }

    async softDeleteWithReplies(
        commentId: string | Types.ObjectId
    ): Promise<{ deletedCount: number; deletedIds: Types.ObjectId[] }> {
        const rootId = new Types.ObjectId(commentId as string);
        const idsToDelete: Types.ObjectId[] = [rootId];
        const visited = new Set<string>([rootId.toString()]);
        let frontier: Types.ObjectId[] = [rootId];

        while (frontier.length > 0) {
            const children = await Comment.find({
                parentId: { $in: frontier },
                isDeleted: false,
            })
                .select("_id")
                .lean();

            const nextFrontier: Types.ObjectId[] = [];
            for (const child of children) {
                const key = child._id.toString();
                if (!visited.has(key)) {
                    visited.add(key);
                    const objId = new Types.ObjectId(child._id);
                    idsToDelete.push(objId);
                    nextFrontier.push(objId);
                }
            }
            frontier = nextFrontier;
        }

        const result = await Comment.updateMany(
            { _id: { $in: idsToDelete }, isDeleted: false },
            { isDeleted: true }
        );

        return {
            deletedCount: result.modifiedCount ?? 0,
            deletedIds: idsToDelete,
        };
    }

    async findActiveIdsByPostId(postId: string | Types.ObjectId): Promise<Types.ObjectId[]> {
        const comments = await Comment.find({
            postId: new Types.ObjectId(postId as string),
            isDeleted: false,
        })
            .select("_id")
            .lean();
        return comments.map((c) => new Types.ObjectId(c._id));
    }

    async softDeleteByPostId(postId: string | Types.ObjectId): Promise<number> {
        const result = await Comment.updateMany(
            { postId: new Types.ObjectId(postId as string), isDeleted: false },
            { isDeleted: true }
        );
        return result.modifiedCount ?? 0;
    }

    async softDeleteByUserId(userId: string | Types.ObjectId): Promise<number> {
        const result = await Comment.updateMany(
            { userId: new Types.ObjectId(userId as string), isDeleted: false },
            { isDeleted: true }
        );
        return result.modifiedCount ?? 0;
    }
}

export default new CommentRepository();

