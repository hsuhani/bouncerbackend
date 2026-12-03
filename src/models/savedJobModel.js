import mongoose from "mongoose";


// ========================================
// SAVED JOB SCHEMA
// ========================================

const savedJobSchema = new mongoose.Schema(
    {
        bouncerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        jobId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true
        }
    },
    {
        timestamps: true
    }
);


savedJobSchema.index(
    { bouncerId: 1, jobId: 1 },
    { unique: true }
);


const SavedJob = mongoose.model("SavedJob", savedJobSchema);

export default SavedJob;