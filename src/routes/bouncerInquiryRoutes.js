import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";

import {
    respondInquirySchema
} from "../middleware/bouncerFeatureValidation.js";

import {
    getInquiries,
    respondToInquiry
} from "../controllers/bouncerInquiryController.js";


const router = express.Router();


// ========================================
// AUTHENTICATION + BOUNCER ROLE
// ========================================

router.use(authMiddleware);

router.use(allowRoles("BOUNCER"));


// ========================================
// RECRUITER CONTACT REQUESTS / INQUIRIES
// ========================================

router.get(
    "/",
    getInquiries
);

router.patch(
    "/:inquiryId/respond",
    validateRequest(respondInquirySchema),
    respondToInquiry
);


export default router;