import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";

import {
    applyJobSchema
} from "../middleware/bouncerFeatureValidation.js";

import {
    getJobs,
    getJobDetails,
    applyToJob,
    toggleSaveJob,
    getSavedJobs,
    getMyApplications,
    withdrawApplication
} from "../controllers/bouncerJobController.js";


const router = express.Router();


// ========================================
// AUTHENTICATION + BOUNCER ROLE
// ========================================

router.use(authMiddleware);

router.use(allowRoles("BOUNCER"));


// ========================================
// JOB OPPORTUNITIES
// ========================================

router.get(
    "/jobs",
    getJobs
);

router.get(
    "/jobs/saved",
    getSavedJobs
);

router.get(
    "/jobs/:jobId",
    getJobDetails
);

router.post(
    "/jobs/:jobId/apply",
    validateRequest(applyJobSchema),
    applyToJob
);

router.post(
    "/jobs/:jobId/save",
    toggleSaveJob
);


// ========================================
// MY APPLICATIONS
// ========================================

router.get(
    "/applications",
    getMyApplications
);

router.delete(
    "/applications/:applicationId",
    withdrawApplication
);


export default router;