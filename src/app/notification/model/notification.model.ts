import { model, Schema, Types } from "mongoose";
import { NotificationTargetModel, NotificationType } from "../enum/notification.enum";

export interface INotification {
    _id?: Types.ObjectId;
    notification_id: Types.ObjectId;
    recipient_id: Types.ObjectId;
    sender_id: Types.ObjectId;
    type: NotificationType;
    target_id: Types.ObjectId | null;
    target_model?: NotificationTargetModel | null;
    source_comment_id?: Types.ObjectId | null;
    message?: string;
    is_read: boolean;
    is_seen?: boolean;
    is_deleted: boolean;
    created_at?: Date;
    updated_at?: Date;
}

const notificationSchema = new Schema<INotification>(
    {
        notification_id: {
            type: Schema.Types.ObjectId,
            unique: true,
            index: true,
            default: function (this: any) {
                return this._id || new Types.ObjectId();
            },
        },
        recipient_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        sender_id: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        type: {
            type: String,
            enum: Object.values(NotificationType),
            required: true,
            index: true,
        },
        target_id: {
            type: Schema.Types.ObjectId,
            default: null,
            index: true,
        },
        target_model: {
            type: String,
            enum: [...Object.values(NotificationTargetModel), null],
            default: null,
        },
        source_comment_id: {
            type: Schema.Types.ObjectId,
            ref: "Comment",
            default: null,
            index: true,
        },
        message: {
            type: String,
            trim: true,
            maxlength: 500,
            default: "",
        },
        is_read: {
            type: Boolean,
            default: false,
            index: true,
        },
        is_deleted: {
            type: Boolean,
            default: false,
            index: true,
        },
    },
    {
        timestamps: {
            createdAt: "created_at",
            updatedAt: "updated_at",
        },
    }
);

notificationSchema.pre("validate", function () {
    if (!this.notification_id && this._id) {
        this.notification_id = this._id;
    }
});

notificationSchema.index({ recipient_id: 1, is_deleted: 1, created_at: -1 });
notificationSchema.index({ recipient_id: 1, is_read: 1, is_deleted: 1, created_at: -1 });

export const Notification = model<INotification>("Notification", notificationSchema);

