import { model, Schema, Types } from "mongoose";

export interface IComment {
    _id?: Types.ObjectId;
    content: string;
    userId: Types.ObjectId;
    postId: Types.ObjectId;
    parentId?: Types.ObjectId | null;
    reactionsCount: number;
    isDeleted: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

const schema = new Schema<IComment>({
    content: {
        type: String,
        required: true,
        trim: true,
        minlength: 1,
        maxlength: 1000,
    },
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    postId: {
        type: Schema.Types.ObjectId,
        ref: "Post",
        required: true,
        index: true,
    },
    parentId: {
        type: Schema.Types.ObjectId,
        ref: "Comment",
        default: null,
        index: true,
    },
    reactionsCount: {
        type: Number,
        default: 0,
    },
    isDeleted: {
        type: Boolean,
        default: false,
        index: true,
    },
}, {
    timestamps: true,
});

schema.index({ postId: 1, isDeleted: 1, createdAt: -1 });

export const Comment = model<IComment>("Comment", schema);

