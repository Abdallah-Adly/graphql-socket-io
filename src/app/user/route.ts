import { Router } from "express";
import userController from "./controller/user.controller";
import { guard, optionalGuard } from "../../lib/auth/guard";
import { validate } from "../../lib/middleware/validation.middleware";
import {
    updateProfileSchema,
    changePasswordSchema,
    updateSettingsSchema,
    searchQuerySchema,
    paginationQuerySchema,
    userIdParamSchema,
    suggestionsQuerySchema,
} from "./dto/user.dto";

export const userRouter = Router();

// Current user profile & actions
userRouter.get("/me", guard, userController.getMe);
userRouter.patch("/profile", guard, validate({ body: updateProfileSchema }), userController.updateProfile);
userRouter.patch("/change-password", guard, validate({ body: changePasswordSchema }), userController.changePassword);
userRouter.patch("/settings", guard, validate({ body: updateSettingsSchema }), userController.updateSettings);
userRouter.delete("/account", guard, userController.deleteAccount);

// Search & Suggestions
userRouter.get("/search", guard, validate({ query: searchQuerySchema }), userController.search);
userRouter.get("/suggestions", guard, validate({ query: suggestionsQuerySchema }), userController.getSuggestions);

// User profile by ID (privacy applied if private)
userRouter.get("/:id", optionalGuard, validate({ params: userIdParamSchema }), userController.getProfile);

// Follow & Unfollow
userRouter.post("/:id/follow", guard, validate({ params: userIdParamSchema }), userController.follow);
userRouter.delete("/:id/unfollow", guard, validate({ params: userIdParamSchema }), userController.unfollow);

// Followers & Following lists
userRouter.get("/:id/followers", optionalGuard, validate({ params: userIdParamSchema, query: paginationQuerySchema }), userController.getFollowers);
userRouter.get("/:id/following", optionalGuard, validate({ params: userIdParamSchema, query: paginationQuerySchema }), userController.getFollowing);
