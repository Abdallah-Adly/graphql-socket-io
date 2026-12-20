import notificationRepository, {
    CreateNotificationInput,
    NotificationRepository,
} from "../repository/notification.repository";
import { NotificationQueryDto } from "../dto/notification.dto";
import { NotificationType } from "../enum/notification.enum";
import { notificationForbidden, notificationNotFound } from "../errors";

export class NotificationService {
    private readonly notificationRepository: NotificationRepository = notificationRepository;

    private attachSeenFlag(notification: any) {
        if (!notification) return notification;
        const plain = typeof notification.toObject === "function" ? notification.toObject() : notification;
        return {
            ...plain,
            is_seen: Boolean(plain.is_read),
        };
    }

    async createNotification(data: CreateNotificationInput) {
        if (
            data.type !== NotificationType.SYSTEM &&
            data.recipient_id.toString() === data.sender_id.toString()
        ) {
            return null;
        }

        const created = await this.notificationRepository.createNotification(data);
        return this.attachSeenFlag(created);
    }

    async safeNotify(data: CreateNotificationInput) {
        try {
            return await this.createNotification(data);
        } catch (err: any) {
            console.warn(`[Notification Warning] Failed to create notification: ${err.message}`);
            return null;
        }
    }

    async safeDeleteByCommentIds(commentIds: (string | any)[]) {
        try {
            return await this.notificationRepository.softDeleteByCommentIds(commentIds);
        } catch (err: any) {
            console.warn(`[Notification Warning] Failed to delete notifications for comments: ${err.message}`);
            return 0;
        }
    }

    async getUserNotifications(userId: string, query: NotificationQueryDto) {
        const page = query.page || 1;
        const limit = query.limit || 20;
        const skip = (page - 1) * limit;

        const { notifications, total, unreadCount, unseenCount } =
            await this.notificationRepository.findUserNotifications(userId, {
                skip,
                limit,
                is_read: query.is_read,
                is_seen: query.is_seen,
                type: query.type,
            });

        return {
            notifications: notifications.map((n) => this.attachSeenFlag(n)),
            unreadCount,
            unseenCount,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async getUnreadCount(userId: string) {
        const unreadCount = await this.notificationRepository.countUnread(userId);
        return { unreadCount, unseenCount: unreadCount };
    }

    async markAsRead(notificationId: string, userId: string) {
        const existing = await this.notificationRepository.findActiveById(notificationId);
        if (!existing) throw notificationNotFound;

        if (existing.recipient_id.toString() !== userId.toString()) {
            throw notificationForbidden;
        }

        if (existing.is_read) {
            const current = await this.notificationRepository.findActiveByIdPopulated(notificationId);
            return this.attachSeenFlag(current);
        }

        const updated = await this.notificationRepository.markAsRead(notificationId);
        if (!updated) throw notificationNotFound;
        return this.attachSeenFlag(updated);
    }

    async markAllAsRead(userId: string) {
        const updatedCount = await this.notificationRepository.markAllAsRead(userId);
        return {
            updatedCount,
            message: "All notifications marked as seen",
        };
    }

    async deleteNotification(notificationId: string, userId: string) {
        const existing = await this.notificationRepository.findActiveById(notificationId);
        if (!existing) throw notificationNotFound;

        if (existing.recipient_id.toString() !== userId.toString()) {
            throw notificationForbidden;
        }

        await this.notificationRepository.softDeleteById(notificationId);
        return { message: "Notification deleted successfully" };
    }
}

export default new NotificationService();
