import mongoose from "mongoose";

const certificationSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        certificationName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        issuingOrganization: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        issueDate: {
            type: Date,
            default: null
        },

        expiryDate: {
            type: Date,
            default: null
        },

        // Cloudinary Document Reference
        document: {
            publicId: {
                type: String,
                required: true
            },

            resourceType: {
                type: String,
                default: "raw"
            },

            deliveryType: {
                type: String,
                default: "authenticated"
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
        }
    },
    {
        timestamps: true
    }
);


const Certification = mongoose.model(
    "Certification",
    certificationSchema
);

export default Certification;