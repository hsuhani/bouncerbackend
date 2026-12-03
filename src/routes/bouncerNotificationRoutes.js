import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";

import {
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead
} from "../controllers/bouncerNotificationController.js";


const router = express.Router();


// ========================================
// AUTHENTICATION + BOUNCER ROLE
// ========================================

router.use(authMiddleware);

router.use(allowRoles("BOUNCER"));


// ========================================
// NOTIFICATIONS
// ========================================

router.get(
    "/",
    getNotifications
);

router.patch(
    "/read-all",
    markAllNotificationsRead
);

router.patch(
    "/:notificationId/read",
    markNotificationRead
);


export default router;