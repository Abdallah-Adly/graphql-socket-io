import { NextFunction, Request, Response } from "express";
import commentService, { CommentService } from "../service/comment.service";

export class CommentController {
    private readonly commentService: CommentService = commentService;

    createComment = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const postId = req.params.postId as string;
            const comment = await this.commentService.createComment(
                req.user!.id,
                postId,
                req.body
            );
            res.status(201).json({
                success: true,
                message: "Comment created successfully",
                data: comment,
            });
        } catch (err) {
            next(err);
        }
    };

    getPostComments = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const postId = req.params.postId as string;
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const result = await this.commentService.getPostComments(
                postId,
                req.user?.id,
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

    getCommentReplies = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const result = await this.commentService.getCommentReplies(
                id,
                req.user?.id,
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

    getSingleComment = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const comment = await this.commentService.getSingleComment(id, req.user?.id);
            res.status(200).json({
                success: true,
                data: comment,
            });
        } catch (err) {
            next(err);
        }
    };

    updateComment = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const updated = await this.commentService.updateComment(
                id,
                req.user!.id,
                req.body
            );
            res.status(200).json({
                success: true,
                message: "Comment updated successfully",
                data: updated,
            });
        } catch (err) {
            next(err);
        }
    };

    deleteComment = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const result = await this.commentService.deleteComment(id, req.user!.id);
            res.status(200).json({
                success: true,
                message: result.message,
            });
        } catch (err) {
            next(err);
        }
    };
}

export default new CommentController();

