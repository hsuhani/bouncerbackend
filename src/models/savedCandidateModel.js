
import mongoose from "mongoose";

const savedCandidateSchema = new mongoose.Schema(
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
    {
        timestamps: true
    }
);

// A recruiter cannot save the same Bouncer twice.
savedCandidateSchema.index(
    { recruiter: 1, bouncer: 1 },
    { unique: true }
);

const SavedCandidate = mongoose.model(
    "SavedCandidate",
    savedCandidateSchema
);

export default SavedCandidate;
