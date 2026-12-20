import { NextFunction, Request, Response } from "express";
import userService, { UserService } from "../service/user.service";

export class UserController {
    private readonly userService: UserService = userService;

    getMe = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const user = await this.userService.getMe(req.user!.id);
            res.status(200).json({ success: true, data: user });
        } catch (err) {
            next(err);
        }
    };

    getProfile = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const profile = await this.userService.getProfile(id, req.user?.id);
            res.status(200).json({ success: true, data: profile });
        } catch (err) {
            next(err);
        }
    };

    updateProfile = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const updated = await this.userService.updateProfile(req.user!.id, req.body);
            res.status(200).json({
                success: true,
                message: "Profile updated successfully",
                data: updated,
            });
        } catch (err) {
            next(err);
        }
    };

    changePassword = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.userService.changePassword(
                req.user!.id,
                req.body.oldPassword,
                req.body.newPassword
            );
            res.status(200).json({ success: true, message: result.message });
        } catch (err) {
            next(err);
        }
    };

    updateSettings = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const settings = await this.userService.updateSettings(req.user!.id, req.body);
            res.status(200).json({
                success: true,
                message: "Settings updated successfully",
                data: settings,
            });
        } catch (err) {
            next(err);
        }
    };

    follow = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const result = await this.userService.followUser(req.user!.id, id);
            res.status(200).json({ success: true, ...result });
        } catch (err) {
            next(err);
        }
    };

    unfollow = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const result = await this.userService.unfollowUser(req.user!.id, id);
            res.status(200).json({ success: true, ...result });
        } catch (err) {
            next(err);
        }
    };

    getFollowers = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const followers = await this.userService.getFollowers(
                id,
                req.user?.id,
                page,
                limit
            );
            res.status(200).json({ success: true, data: followers });
        } catch (err) {
            next(err);
        }
    };

    getFollowing = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = req.params.id as string;
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const following = await this.userService.getFollowing(
                id,
                req.user?.id,
                page,
                limit
            );
            res.status(200).json({ success: true, data: following });
        } catch (err) {
            next(err);
        }
    };

    search = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const query = (req.query.q as string) || "";
            const page = Number(req.query.page) || 1;
            const limit = Number(req.query.limit) || 20;
            const results = await this.userService.searchUsers(
                query,
                req.user?.id,
                page,
                limit
            );
            res.status(200).json({ success: true, data: results });
        } catch (err) {
            next(err);
        }
    };

    getSuggestions = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const limit = Number(req.query.limit) || 10;
            const suggestions = await this.userService.getSuggestions(req.user!.id, limit);
            res.status(200).json({ success: true, data: suggestions });
        } catch (err) {
            next(err);
        }
    };

    deleteAccount = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const result = await this.userService.deleteAccount(req.user!.id);
            res.status(200).json({ success: true, message: result.message });
        } catch (err) {
            next(err);
        }
    };
}

export default new UserController();
