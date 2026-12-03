
import mongoose from "mongoose";

const recentlyViewedBouncerSchema = new mongoose.Schema(
    {
        recruiter: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        bouncer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    { timestamps: true }
);

recentlyViewedBouncerSchema.index(
    { recruiter: 1, bouncer: 1 },
    { unique: true }
);

export default mongoose.model(
    "RecentlyViewedBouncer",
    recentlyViewedBouncerSchema
);
