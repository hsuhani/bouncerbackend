
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import requestLogger from "./middleware/requestLogger.js";
import errorHandler from "./middleware/errorHandler.js";

import authRoutes from "./routes/authRoutes.js";
import recruiterRoutes from "./routes/recruiterRoutes.js";
import bouncerProfileRoutes from "./routes/bouncerProfileRoutes.js";
import kycRoutes from "./routes/kycRoutes.js";
import availabilityRoutes from "./routes/availabilityRoutes.js";
import bouncerReviewRoutes from "./routes/bouncerReviewRoutes.js";
import bouncerNotificationRoutes from "./routes/bouncerNotificationRoutes.js";
import bouncerDashboardRoutes from "./routes/bouncerDashboardRoutes.js";
import bouncerInquiryRoutes from "./routes/bouncerInquiryRoutes.js";
import bouncerJobRoutes from "./routes/bouncerJobRoutes.js";


const app = express();


// ========================================
// BASIC SECURITY
// ========================================

app.disable("x-powered-by");

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "cross-origin"
        }
    })
);


// ========================================
// CORS
// Required for Flutter Web / browser clients.
// Native Flutter Android and iOS apps do not
// normally send browser Origin headers.
// ========================================



// ========================================
// REQUEST BODY PARSING
// ========================================

app.use(express.json({
    limit: "20kb"
}));

app.use(express.urlencoded({
    extended: false,
    limit: "20kb"
}));


// ========================================
// REQUEST LOGGING
// ========================================

app.use(requestLogger);


// ========================================
// GLOBAL RATE LIMITING
// ========================================

const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 150,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

app.use("/api", globalLimiter);


// ========================================
// AUTH ROUTES
// ========================================

app.use("/api/auth", authRoutes);


// ========================================
// RECRUITER ROUTES
// ========================================

app.use("/api/recruiter", recruiterRoutes);


// ========================================
// BOUNCER ROUTES
// ========================================

app.use("/api/bouncer/notifications", bouncerNotificationRoutes);

app.use("/api/bouncer/reviews", bouncerReviewRoutes);

app.use("/api/bouncer/inquiries", bouncerInquiryRoutes);

app.use("/api/bouncer/availability", availabilityRoutes);

app.use("/api/bouncer/kyc", kycRoutes);

app.use("/api/bouncer", bouncerJobRoutes);

app.use("/api/bouncer", bouncerProfileRoutes);

app.use("/api/bouncer", bouncerDashboardRoutes);


// ========================================
// HEALTH CHECK
// ========================================

app.get("/health", (req, res) => {
    return res.status(200).json({
        success: true,
        status: "ok"
    });
});

app.get("/health/ready", (req, res) => {

    const ready = mongoose.connection.readyState === 1;

    return res.status(ready ? 200 : 503).json({
        success: ready,
        status: ready ? "ready" : "not_ready"
    });
});


// ========================================
// ROOT ROUTE
// ========================================

app.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "ShieldForce API is running"
    });
});


// ========================================
// 404 HANDLER
// ========================================

app.use("/api", (req, res) => {
    return res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Route not found"
    });
});


// ========================================
// GLOBAL ERROR HANDLER
// Always keep this at the end.
// ========================================

app.use(errorHandler);


export default app;
