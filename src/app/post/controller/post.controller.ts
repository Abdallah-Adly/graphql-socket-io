import { NextFunction, Request, Response } from "express";
import postService, { PostService } from "../service/post.service";

export class PostController {
    private readonly postService: PostService = postService;

    createPost = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const post = await this.postService.createPost(req.user!.id, req.body);
            res.status(201).json({
                success: true,
                message: "Post created successfully",
                data: post,
            });
        } catch (err) {
            next(err);
        }
    };

    getMyPosts = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const result = await this.postService.getMyPosts(req.user!.id, page, limit);
            res.status(200).json({
                success: true,
                data: result,
            });
        } catch (err) {
            next(err);
        }
    };

    getUserPosts = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const userId = req.params.userId as string;
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const result = await this.postService.getUserPosts(
                userId,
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

    getHomeFeed = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const result = await this.postService.getHomeFeed(req.user!.id, page, limit);
            res.status(200).json({
                success: true,
                data: result,
            });
        } catch (err) {
            next(err);
        }
    };

    getExploreFeed = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const result = await this.postService.getExploreFeed(req.user?.id, page, limit);
            res.status(200).json({
                success: true,
                data: result,
            });
        } catch (err) {
            next(err);
        }
    };

    getSinglePost = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const post = await this.postService.getSinglePost(id, req.user?.id);
            res.status(200).json({
                success: true,
                data: post,
            });
        } catch (err) {
            next(err);
        }
    };

    updatePost = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const updated = await this.postService.updatePost(id, req.user!.id, req.body);
            res.status(200).json({
                success: true,
                message: "Post updated successfully",
                data: updated,
            });
        } catch (err) {
            next(err);
        }
    };

    deletePost = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const result = await this.postService.deletePost(id, req.user!.id);
            res.status(200).json({
                success: true,
                message: result.message,
            });
        } catch (err) {
            next(err);
        }
    };
}

export default new PostController();

