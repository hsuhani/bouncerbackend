
import mongoose from "mongoose";

const otpSessionSchema = new mongoose.Schema(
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

        expiresAt: {
            type: Date,
            required: true,
            index: { expires: 0 }
        },

        attempts: {
            type: Number,
            default: 0
        },

        lastSentAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
);

const OtpSession = mongoose.model("OtpSession", otpSessionSchema);

export default OtpSession;
