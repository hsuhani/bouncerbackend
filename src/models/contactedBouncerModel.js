import mongoose from "mongoose";

const contactedBouncerSchema = new mongoose.Schema({
    recruiter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    bouncer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    contactMethod: {
        type: String,
        enum: ["CALL", "WHATSAPP", "EMAIL"],
        required: true
    },
    contactedAt: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

contactedBouncerSchema.index(
    { recruiter: 1, bouncer: 1 },
    { unique: true }
);

const ContactedBouncer = mongoose.model(
    "ContactedBouncer",
    contactedBouncerSchema
);

export default ContactedBouncer;