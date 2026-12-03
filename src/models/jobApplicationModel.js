import mongoose from "mongoose";

// ========================================
// JOB APPLICATION SCHEMA
// ========================================

const jobApplicationSchema = new mongoose.Schema(
    {
        jobId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true
        },

        bouncerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        coverNote: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: ""
        },

        status: {
            type: String,
            enum: ["PENDING", "ACCEPTED", "REJECTED", "HIRED"],
            default: "PENDING"
        },

        pipelineStage: {
            type: String,
            enum: ["NEW", "REVIEWED", "SHORTLISTED", "HIRED", "REJECTED"],
            default: "NEW"
        }
    },
    {
        timestamps: true
    }
);


// Prevent duplicate application by same bouncer for same job
jobApplicationSchema.index(
    { jobId: 1, bouncerId: 1 },
    { unique: true }
);
jobApplicationSchema.index({ jobId: 1, pipelineStage: 1, createdAt: -1 });
jobApplicationSchema.index({ bouncerId: 1, createdAt: -1 });


const JobApplication = mongoose.model(
    "JobApplication",
    jobApplicationSchema
);

export default JobApplication;