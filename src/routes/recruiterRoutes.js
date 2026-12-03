
import express from "express";

import {
    getBouncers,
    getBouncerProfile,
    saveBouncerProfile,
    deleteSavedBouncer,
    getSavedBouncerList,
    getRecentlyViewedBouncerList,
    contactBouncer,
    getContactedBouncerList,
    createJob,
    getMyJobs,
    getJobDetails,
    updateJob,
    publishJob,
    closeJob,
    deleteDraftJob,
    getApplicants,
    changeApplicantStatus,
    getDashboardStats
} from "../controllers/recruiterController.js";

import { validateRequest } from "../middleware/validateRequest.js";

import {
    createJobSchema,
    updateJobSchema,
    updateApplicantStatusSchema,
    contactBouncerSchema
} from "../middleware/recruiterValidation.js";

import authMiddleware from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(authMiddleware, allowRoles("RECRUITER"));

// Dashboard
router.get("/dashboard/stats", getDashboardStats);

// Bouncer APIs
router.get("/bouncers", getBouncers);
router.get("/bouncers/:id", getBouncerProfile);
router.post("/bouncers/:id/save", saveBouncerProfile);
router.delete("/bouncers/:id/save", deleteSavedBouncer);
router.get("/saved-bouncers", getSavedBouncerList);

// Recently Viewed Bouncers
router.get("/recently-viewed-bouncers", getRecentlyViewedBouncerList);

// Contacted Bouncers
router.get("/contacted-bouncers", getContactedBouncerList);
router.post(
    "/bouncers/:id/contact",
    validateRequest(contactBouncerSchema),
    contactBouncer
);

// Job APIs
router.post("/jobs", validateRequest(createJobSchema), createJob);
router.get("/jobs", getMyJobs);
router.get("/jobs/:id", getJobDetails);

router.patch(
    "/jobs/:id",
    validateRequest(updateJobSchema),
    updateJob
);

router.patch("/jobs/:id/publish", publishJob);
router.patch("/jobs/:id/close", closeJob);
router.delete("/jobs/:id", deleteDraftJob);

// Applicant APIs
router.get("/jobs/:id/applicants", getApplicants);

router.patch(
    "/applications/:applicationId/status",
    validateRequest(updateApplicantStatusSchema),
    changeApplicantStatus
);

export default router;
