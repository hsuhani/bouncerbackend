import mongoose from "mongoose";


// ========================================
// JOB SCHEMA
// ========================================

const jobSchema = new mongoose.Schema(
    {
        recruiterId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        companyName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        isCompanyVerified: {
            type: Boolean,
            default: false
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        jobType: {
            type: String,
            enum: [
                "EVENT",
                "NIGHTCLUB",
                "CORPORATE",
                "VIP_PROTECTION",
                "HOTEL",
                "OTHER"
            ],
            default: "EVENT"
        },

        city: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        venueAddress: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },

        eventDate: {
            type: Date,
            required: true
        },

        startTime: {
            type: String,
            required: true,
            trim: true
        },

        endTime: {
            type: String,
            required: true,
            trim: true
        },

        durationHours: {
            type: Number,
            min: 1,
            default: 8
        },

        payPerShift: {
            type: Number,
            required: true,
            min: 0
        },

        paymentType: {
            type: String,
            enum: ["PER_SHIFT", "PER_DAY", "PER_HOUR"],
            default: "PER_SHIFT"
        },

        requiredExperienceYears: {
            type: Number,
            min: 0,
            default: 0
        },

        positionsCount: {
            type: Number,
            min: 1,
            default: 1
        },

        skillsRequired: {
            type: [String],
            default: []
        },

        description: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },

        responsibilities: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },

        status: {
            type: String,
            enum: ["ACTIVE", "DRAFT", "CLOSED"],
            default: "ACTIVE"
        }
    },
    {
        timestamps: true
    }
);


jobSchema.index({ status: 1, city: 1, eventDate: 1 });
jobSchema.index({ recruiterId: 1, createdAt: -1 });

const Job = mongoose.model("Job", jobSchema);

export default Job;