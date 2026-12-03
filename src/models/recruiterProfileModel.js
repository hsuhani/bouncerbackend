import mongoose from "mongoose";

const recruiterProfileSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        companyName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120
        },

        companyType: {
            type: String,
            required: true,
            trim: true,
            maxlength: 80
        },

        city: {
            type: String,
            trim: true,
            default: ""
        },

        state: {
            type: String,
            trim: true,
            default: ""
        },

        country: {
            type: String,
            trim: true,
            default: "India"
        },

        pincode: {
            type: String,
            trim: true,
            default: ""
        },

        companyAddress: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },

        // GSTIN is added later through PATCH
        gstin: {
            type: String,
            trim: true,
            uppercase: true,
            match: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
        },

        // Optional company email, separate from User.email
        companyWorkEmail: {
            type: String,
            trim: true,
            lowercase: true,
            default: ""
        },

        verificationStatus: {
            type: String,
            enum: ["PENDING", "VERIFIED", "REJECTED"],
            default: "PENDING"
        }
    },
    { timestamps: true }
);

// Allow multiple profiles without GSTIN.
// Once supplied, GSTIN must be unique.
recruiterProfileSchema.index(
    { gstin: 1 },
    { unique: true, sparse: true }
);

const RecruiterProfile = mongoose.model(
    "RecruiterProfile",
    recruiterProfileSchema
);

export default RecruiterProfile;