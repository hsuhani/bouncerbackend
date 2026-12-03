
import mongoose from "mongoose";

const passwordResetSchema = new mongoose.Schema(
    {
        phone: {
            type: String,
            required: true,
            unique: true
        },
        sessionId: {
            type: String,
            required: true,
            select: false
        },
        attempts: {
            type: Number,
            default: 0
        },
        lastSentAt: {
            type: Date,
            required: true
        },
        expiresAt: {
            type: Date,
            required: true
        }
    },
    { timestamps: true }
);

passwordResetSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const PasswordReset = mongoose.model(
    "PasswordReset",
    passwordResetSchema
);

export default PasswordReset;
