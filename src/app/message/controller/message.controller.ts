import { NextFunction, Request, Response } from "express";
import messageService, { MessageService } from "../service/message.service";

export class MessageController {
    private readonly messageService: MessageService = messageService;

    sendMessage = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { receiverId, content } = req.body;
            const message = await this.messageService.sendMessage(
                req.user!.id,
                receiverId,
                content
            );
            res.status(201).json({
                success: true,
                message: "Message sent successfully",
                data: message,
            });
        } catch (err) {
            next(err);
        }
    };

    getConversationHistory = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.params.userId as string;
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 30;
            const result = await this.messageService.getConversationHistory(
                req.user!.id,
                userId,
                page,
                limit
            );
            res.status(200).json({
                success: true,
                data: result,
            });
        } catch (err) {
            next(err);
        }
    };

    getConversations = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const conversations = await this.messageService.getConversations(req.user!.id);
            res.status(200).json({
                success: true,
                data: conversations,
            });
        } catch (err) {
            next(err);
        }
    };
}

export default new MessageController();
