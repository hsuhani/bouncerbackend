import mongoose from "mongoose";


// ========================================
// REVIEW SCHEMA
// ========================================

const reviewSchema = new mongoose.Schema(
    {
        bouncerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        recruiterId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        reviewerName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        companyName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5
        },

        comment: {
            type: String,
            trim: true,
            maxlength: 1500,
            default: ""
        },

        isVerifiedEmployment: {
            type: Boolean,
            default: true
        },

        isReported: {
            type: Boolean,
            default: false
        },

        reportReason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },

        reportedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);


reviewSchema.index({ bouncerId: 1, createdAt: -1 });
reviewSchema.index({ recruiterId: 1, createdAt: -1 });

const Review = mongoose.model("Review", reviewSchema);

export default Review;