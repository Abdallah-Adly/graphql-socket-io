import { Types } from "mongoose";
import { AbstractRepository } from "../../../lib/db/abstract.repository";
import { IMessage, Message } from "../model/message.model";

export interface CreateMessageInput {
    senderId: string | Types.ObjectId;
    receiverId: string | Types.ObjectId;
    content: string;
}

export class MessageRepository extends AbstractRepository<IMessage> {
    constructor() {
        super(Message);
    }

    async createMessage(data: CreateMessageInput) {
        return Message.create({
            senderId: new Types.ObjectId(data.senderId as string),
            receiverId: new Types.ObjectId(data.receiverId as string),
            content: data.content,
            isRead: false,
            isDeleted: false,
        });
    }

    async findActiveByIdPopulated(id: string | Types.ObjectId) {
        return Message.findOne({ _id: id, isDeleted: false })
            .populate("senderId", "userName email avatar")
            .populate("receiverId", "userName email avatar")
            .lean();
    }

    async getConversationHistory(
        userAId: string | Types.ObjectId,
        userBId: string | Types.ObjectId,
        skip: number = 0,
        limit: number = 30
    ) {
        const userA = new Types.ObjectId(userAId as string);
        const userB = new Types.ObjectId(userBId as string);

        const filter = {
            isDeleted: false,
            $or: [
                { senderId: userA, receiverId: userB },
                { senderId: userB, receiverId: userA },
            ],
        };

        const [messages, total] = await Promise.all([
            Message.find(filter)
                .populate("senderId", "userName email avatar")
                .populate("receiverId", "userName email avatar")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Message.countDocuments(filter),
        ]);

        return { messages, total };
    }

    async getUserConversations(userId: string | Types.ObjectId) {
        const userObjectId = new Types.ObjectId(userId as string);

        return Message.aggregate([
            {
                $match: {
                    isDeleted: false,
                    $or: [
                        { senderId: userObjectId },
                        { receiverId: userObjectId },
                    ],
                },
            },
            { $sort: { createdAt: -1 } },
            {
                $addFields: {
                    peerId: {
                        $cond: [
                            { $eq: ["$senderId", userObjectId] },
                            "$receiverId",
                            "$senderId",
                        ],
                    },
                },
            },
            {
                $group: {
                    _id: "$peerId",
                    lastMessage: { $first: "$$ROOT" },
                    unreadCount: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$receiverId", userObjectId] },
                                        { $eq: ["$isRead", false] },
                                    ],
                                },
                                1,
                                0,
                            ],
                        },
                    },
                },
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "peer",
                },
            },
            { $unwind: "$peer" },
            { $match: { "peer.isDeleted": false } },
            { $sort: { "lastMessage.createdAt": -1 } },
            {
                $project: {
                    _id: 0,
                    user: {
                        _id: "$peer._id",
                        userName: "$peer.userName",
                        email: "$peer.email",
                        avatar: "$peer.avatar",
                    },
                    lastMessage: {
                        _id: "$lastMessage._id",
                        senderId: "$lastMessage.senderId",
                        receiverId: "$lastMessage.receiverId",
                        content: "$lastMessage.content",
                        isRead: "$lastMessage.isRead",
                        createdAt: "$lastMessage.createdAt",
                        updatedAt: "$lastMessage.updatedAt",
                    },
                    unreadCount: 1,
                },
            },
        ]);
    }
}

export default new MessageRepository();
