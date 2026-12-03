import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateRequest.js";

import { reportReviewSchema } from "../middleware/bouncerFeatureValidation.js";

import {
  getMyReviews,
  reportReview,
} from "../controllers/bouncerReviewController.js";

const router = express.Router();

// ========================================
// AUTHENTICATION + BOUNCER ROLE
// ========================================

router.use(authMiddleware);

router.use(allowRoles("BOUNCER"));

// ========================================
// RATINGS & EMPLOYMENT REVIEWS
// ========================================

router.get("/", getMyReviews);

router.post(
  "/:reviewId/report",
  validateRequest(reportReviewSchema),
  reportReview,
);

export default router;
