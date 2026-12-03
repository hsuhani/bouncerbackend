import mongoose from "mongoose";


// ========================================
// RECRUITER INQUIRY SCHEMA
// ========================================

const recruiterInquirySchema = new mongoose.Schema(
    {
        recruiterId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        bouncerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        companyName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        jobTitle: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        venueLocation: {
            type: String,
            required: true,
            trim: true,
            maxlength: 250
        },

        eventDate: {
            type: Date,
            required: true
        },

        shiftHours: {
            type: String,
            required: true,
            trim: true
        },

        offeredPay: {
            type: Number,
            required: true,
            min: 0
        },

        message: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        status: {
            type: String,
            enum: ["PENDING", "ACCEPTED", "DECLINED"],
            default: "PENDING"
        },

        bouncerReply: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        respondedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);


recruiterInquirySchema.index({ bouncerId: 1, createdAt: -1 });
recruiterInquirySchema.index({ recruiterId: 1, createdAt: -1 });

const RecruiterInquiry = mongoose.model(
    "RecruiterInquiry",
    recruiterInquirySchema
);

export default RecruiterInquiry;