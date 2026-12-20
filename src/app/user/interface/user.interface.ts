import { Types } from "mongoose";
import { Provider, Gender } from "../../auth/enum/enum";

export interface IUser {
    _id?: Types.ObjectId;
    userName: string;
    email: string;
    password?: string;
    phoneNumber?: string;
    gender: Gender;
    provider: Provider;
    bio?: string;
    avatar?: string;
    isVerified?: boolean;
    twoStepVerification?: boolean;
    isPrivate?: boolean;
    followersCount?: number;
    followingCount?: number;
    isDeleted?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}
