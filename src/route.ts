import { Router } from "express";
import { authRouter } from "./app/auth/route";
import { userRouter } from "./app/user/route";
import { postRouter } from "./app/post/route";
import { commentRouter } from "./app/comment/route";
import { notificationRouter } from "./app/notification/route";
import { messageRouter } from "./app/message/route";

export const router = Router();

router.use("/auth", authRouter);
router.use("/user", userRouter);
router.use("/post", postRouter);
router.use("/comment", commentRouter);
router.use("/notification", notificationRouter);
router.use("/message", messageRouter);
