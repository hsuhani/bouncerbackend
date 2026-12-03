import mongoose from "mongoose";


// Aadhaar Document Schema
const aadhaarDocumentSchema = new mongoose.Schema(
    {
        publicId: {
            type: String,
            required: true
        },

        resourceType: {
            type: String,
            default: "image",
            enum: ["image"]
        },

        deliveryType: {
            type: String,
            default: "authenticated",
            enum: ["authenticated"]
        },

        format: {
            type: String,
            required: true
        },

        originalName: {
            type: String,
            required: true
        },

        bytes: {
            type: Number,
            default: 0
        }
    },
    { _id: false }
);


// Main KYC Schema
const kycSchema = new mongoose.Schema(
    {
        // Existing User reference
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        documentType: {
            type: String,
            enum: ["AADHAAR"],
            default: "AADHAAR"
        },

        // Store only last 4 digits
        aadhaarLast4: {
            type: String,
            required: true,
            match: /^\d{4}$/
        },

        // Aadhaar Front Document
        frontDocument: {
            type: aadhaarDocumentSchema,
            required: true
        },

        // Aadhaar Back Document
        backDocument: {
            type: aadhaarDocumentSchema,
            required: true
        }
    },
    {
        timestamps: true
    }
);


const Kyc = mongoose.model("Kyc", kycSchema);

export default Kyc;