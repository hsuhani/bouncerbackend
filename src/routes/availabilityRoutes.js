
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";

import {
    getAvailability,
    updateAvailability,
    addBookedDates,
    deleteBookedDates
} from "../controllers/availabilityController.js";


const router = express.Router();


// ========================================
// AUTHENTICATION + BOUNCER ROLE
// ========================================

router.use(authMiddleware);

router.use(allowRoles("BOUNCER"));


// ========================================
// 1. GET AVAILABILITY
// GET /api/bouncer/availability
// ========================================

router.get(
    "/",
    getAvailability
);


// ========================================
// 2. UPDATE AVAILABILITY STATUS
// PATCH /api/bouncer/availability
// ========================================

router.patch(
    "/",
    updateAvailability
);


// ========================================
// 3. ADD BOOKED DATES
// POST /api/bouncer/availability/booked-dates
// ========================================

router.post(
    "/booked-dates",
    addBookedDates
);


// ========================================
// 4. DELETE BOOKED DATES
// DELETE /api/bouncer/availability/booked-dates/:periodId
// ========================================

router.delete(
    "/booked-dates/:periodId",
    deleteBookedDates
);


export default router;
