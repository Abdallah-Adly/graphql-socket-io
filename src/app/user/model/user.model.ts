import { model, Schema } from 'mongoose';
import { Provider, Gender } from '../../auth/enum/enum';
import { IUser } from '../interface/user.interface';

const schema = new Schema<IUser>({
    userName: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 30,
        index: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        index: true
    },
    password: {
        type: String,
        required: function (this: any) {
            return this.provider === Provider.LOCAL;
        },
        trim: true,
    },
    provider: {
        type: Number,
        default: Provider.LOCAL,
        enum: Provider,
    },
    gender: {
        type: Number,
        enum: Gender,
        default: Gender.MALE
    },
    phoneNumber: {
        type: String,
        trim: true
    },
    bio: {
        type: String,
        trim: true,
        maxlength: 250,
        default: ""
    },
    avatar: {
        type: String,
        default: ""
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    twoStepVerification: {
        type: Boolean,
        default: false
    },
    isPrivate: {
        type: Boolean,
        default: false,
        index: true
    },
    followersCount: {
        type: Number,
        default: 0
    },
    followingCount: {
        type: Number,
        default: 0
    },
    isDeleted: {
        type: Boolean,
        default: false,
        index: true
    }
}, {
    timestamps: true
});

schema.index({ userName: 'text', email: 'text' });

export const User = model<IUser>('User', schema);
