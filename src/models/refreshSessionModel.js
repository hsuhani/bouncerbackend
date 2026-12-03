
import mongoose from "mongoose";

const refreshSessionSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        currentTokenHash: {
            type: String,
            required: true,
            select: false
        },
        usedTokenHashes: {
            type: [String],
            default: [],
            select: false
        },
        expiresAt: {
            type: Date,
            required: true
        },
        revokedAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

// Automatically remove expired sessions from MongoDB
refreshSessionSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const RefreshSession = mongoose.model(
    "RefreshSession",
    refreshSessionSchema
);

export default RefreshSession;
