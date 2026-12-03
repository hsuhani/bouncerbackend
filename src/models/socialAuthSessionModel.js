
import mongoose from "mongoose";

const socialAuthSessionSchema = new mongoose.Schema(
    {
        provider: {
            type: String,
            enum: ["GOOGLE", "FACEBOOK"],
            required: true
        },

        providerId: {
            type: String,
            required: true
        },

        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },

        fullName: {
            type: String,
            default: ""
        },

        tokenHash: {
            type: String,
            required: true,
            unique: true
        },

        expiresAt: {
            type: Date,
            required: true
        }
    },
    { timestamps: true }
);

socialAuthSessionSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const SocialAuthSession = mongoose.model(
    "SocialAuthSession",
    socialAuthSessionSchema
);

export default SocialAuthSession;
