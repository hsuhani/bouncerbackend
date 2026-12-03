import mongoose from "mongoose";


// ========================================
// NOTIFICATION SCHEMA
// ========================================

const notificationSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        type: {
            type: String,
            enum: [
                "HIRING_INQUIRY",
                "APPLICATION_STATUS",
                "KYC_STATUS",
                "SYSTEM"
            ],
            default: "SYSTEM"
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        message: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        referenceId: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },

        isRead: {
            type: Boolean,
            default: false
        },

        readAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);


notificationSchema.index({ userId: 1, createdAt: -1 });


const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;