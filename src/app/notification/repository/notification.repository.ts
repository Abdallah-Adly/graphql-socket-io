import { Types } from "mongoose";
import { AbstractRepository } from "../../../lib/db/abstract.repository";
import { NotificationTargetModel, NotificationType } from "../enum/notification.enum";
import { INotification, Notification } from "../model/notification.model";

export interface CreateNotificationInput {
    recipient_id: string | Types.ObjectId;
    sender_id: string | Types.ObjectId;
    type: NotificationType;
    target_id?: string | Types.ObjectId | null;
    target_model?: NotificationTargetModel | null;
    source_comment_id?: string | Types.ObjectId | null;
    message?: string;
}

export interface FindNotificationsOptions {
    skip?: number;
    limit?: number;
    is_read?: boolean;
    is_seen?: boolean;
    type?: NotificationType;
}

export class NotificationRepository extends AbstractRepository<INotification> {
    constructor() {
        super(Notification);
    }

    async createNotification(data: CreateNotificationInput) {
        const docId = new Types.ObjectId();
        return Notification.create({
            _id: docId,
            notification_id: docId,
            recipient_id: new Types.ObjectId(data.recipient_id as string),
            sender_id: new Types.ObjectId(data.sender_id as string),
            type: data.type,
            target_id: data.target_id ? new Types.ObjectId(data.target_id as string) : null,
            target_model: data.target_model ?? null,
            source_comment_id: data.source_comment_id
                ? new Types.ObjectId(data.source_comment_id as string)
                : null,
            message: data.message ?? "",
            is_read: false,
            is_deleted: false,
        });
    }

    async findActiveById(id: string | Types.ObjectId) {
        const objectId = new Types.ObjectId(id as string);
        return Notification.findOne({
            $or: [{ _id: objectId }, { notification_id: objectId }],
            is_deleted: false,
        });
    }

    async findActiveByIdPopulated(id: string | Types.ObjectId) {
        const objectId = new Types.ObjectId(id as string);
        return Notification.findOne({
            $or: [{ _id: objectId }, { notification_id: objectId }],
            is_deleted: false,
        })
            .populate("sender_id", "userName email avatar")
            .lean();
    }

    async findUserNotifications(
        recipientId: string | Types.ObjectId,
        options: FindNotificationsOptions = {}
    ) {
        const { skip = 0, limit = 20, is_read, is_seen, type } = options;
        const recipientObjectId = new Types.ObjectId(recipientId as string);

        const filter: Record<string, any> = {
            recipient_id: recipientObjectId,
            is_deleted: false,
        };

        const seenFilter = is_seen !== undefined ? is_seen : is_read;
        if (seenFilter !== undefined) {
            filter.is_read = seenFilter;
        }
        if (type !== undefined) {
            filter.type = type;
        }

        const [notifications, total, unreadCount] = await Promise.all([
            Notification.find(filter)
                .populate("sender_id", "userName email avatar")
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Notification.countDocuments(filter),
            Notification.countDocuments({
                recipient_id: recipientObjectId,
                is_read: false,
                is_deleted: false,
            }),
        ]);

        return { notifications, total, unreadCount, unseenCount: unreadCount };
    }

    async countUnread(recipientId: string | Types.ObjectId): Promise<number> {
        return Notification.countDocuments({
            recipient_id: new Types.ObjectId(recipientId as string),
            is_read: false,
            is_deleted: false,
        });
    }

    async markAsRead(id: string | Types.ObjectId) {
        const objectId = new Types.ObjectId(id as string);
        return Notification.findOneAndUpdate(
            {
                $or: [{ _id: objectId }, { notification_id: objectId }],
                is_deleted: false,
            },
            { is_read: true },
            { new: true }
        )
            .populate("sender_id", "userName email avatar")
            .lean();
    }

    async markAllAsRead(recipientId: string | Types.ObjectId): Promise<number> {
        const result = await Notification.updateMany(
            {
                recipient_id: new Types.ObjectId(recipientId as string),
                is_read: false,
                is_deleted: false,
            },
            { is_read: true }
        );
        return result.modifiedCount ?? 0;
    }

    async softDeleteById(id: string | Types.ObjectId) {
        const objectId = new Types.ObjectId(id as string);
        return Notification.findOneAndUpdate(
            {
                $or: [{ _id: objectId }, { notification_id: objectId }],
                is_deleted: false,
            },
            { is_deleted: true },
            { new: true }
        );
    }

    async softDeleteByCommentIds(commentIds: (string | Types.ObjectId)[]): Promise<number> {
        if (commentIds.length === 0) return 0;
        const objectIds = commentIds.map((id) => new Types.ObjectId(id as string));

        const result = await Notification.updateMany(
            {
                is_deleted: false,
                $or: [
                    { source_comment_id: { $in: objectIds } },
                    {
                        target_model: NotificationTargetModel.COMMENT,
                        target_id: { $in: objectIds },
                    },
                ],
            },
            { is_deleted: true }
        );
        return result.modifiedCount ?? 0;
    }
}

export default new NotificationRepository();
