import { NextFunction, Request, Response } from "express";
import notificationService, { NotificationService } from "../service/notification.service";
import { NotificationQueryDto } from "../dto/notification.dto";

export class NotificationController {
    private readonly notificationService: NotificationService = notificationService;

    getNotifications = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const query = req.query as unknown as NotificationQueryDto;
            const result = await this.notificationService.getUserNotifications(
                req.user!.id,
                query
            );
            res.status(200).json({
                success: true,
                data: result,
            });
        } catch (err) {
            next(err);
        }
    };

    getUnreadCount = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.notificationService.getUnreadCount(req.user!.id);
            res.status(200).json({
                success: true,
                data: result,
            });
        } catch (err) {
            next(err);
        }
    };

    markAsRead = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const notification = await this.notificationService.markAsRead(id, req.user!.id);
            res.status(200).json({
                success: true,
                message: "Notification marked as read",
                data: notification,
            });
        } catch (err) {
            next(err);
        }
    };

    markAllAsRead = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.notificationService.markAllAsRead(req.user!.id);
            res.status(200).json({
                success: true,
                message: result.message,
                data: { updatedCount: result.updatedCount },
            });
        } catch (err) {
            next(err);
        }
    };

    deleteNotification = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const result = await this.notificationService.deleteNotification(id, req.user!.id);
            res.status(200).json({
                success: true,
                message: result.message,
            });
        } catch (err) {
            next(err);
        }
    };
}

export default new NotificationController();

