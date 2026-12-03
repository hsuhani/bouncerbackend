import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../src/config/database.js";

// Import every model so Mongoose registers its declared indexes.
import "../src/models/userModel.js";
import "../src/models/refreshSessionModel.js";
import "../src/models/otpSessionModel.js";
import "../src/models/passwordResetModel.js";
import "../src/models/recruiterProfileModel.js";
import "../src/models/bouncerProfileModel.js";
import "../src/models/jobModel.js";
import "../src/models/jobApplicationModel.js";
import "../src/models/savedCandidateModel.js";
import "../src/models/savedJobModel.js";
import "../src/models/contactedBouncerModel.js";
import "../src/models/recentlyViewedBouncerModel.js";
import "../src/models/availabilityModel.js";
import "../src/models/certificationModel.js";
import "../src/models/kycModel.js";
import "../src/models/notificationModel.js";
import "../src/models/recruiterInquiryModel.js";
import "../src/models/reviewModel.js";

try {
    await connectDB();
    for (const name of mongoose.modelNames()) {
        await mongoose.model(name).createIndexes();
        console.log(`Indexes ensured: ${name}`);
    }
    await mongoose.disconnect();
    process.exit(0);
} catch (error) {
    console.error("Index creation failed:", error.message);
    await mongoose.disconnect();
    process.exit(1);
}
