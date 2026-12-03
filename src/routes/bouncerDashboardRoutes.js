import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";

import {
    getBouncerDashboard,
    getFeaturedBouncers
} from "../controllers/bouncerDashboardController.js";


const router = express.Router();


// ========================================
// AUTHENTICATED: BOUNCER DASHBOARD
// GET /api/bouncer/dashboard
// ========================================

router.get(
    "/dashboard",
    authMiddleware,
    allowRoles("BOUNCER"),
    getBouncerDashboard
);

// PUBLIC: FEATURED VERIFIED BOUNCERS
router.get(
    "/featured",
    getFeaturedBouncers
);

export default router;