import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import allowRoles from "../middleware/roleMiddleware.js";

import { validateRequest } from "../middleware/validateRequest.js";

import {
    createKycSchema,
    updateKycSchema
} from "../middleware/kycValidation.js";

import {
    kycDocumentUpload
} from "../middleware/profileUpload.js";

import {
    getKyc,
    createKyc,
    updateKyc,
    deleteKyc
} from "../controllers/kycController.js";


const router = express.Router();


// ========================================
// AUTHENTICATION + BOUNCER ROLE
// ========================================

router.use(authMiddleware);

router.use(allowRoles("BOUNCER"));


// ========================================
// GET KYC
// ========================================

router.get(
    "/aadhaar",
    getKyc
);


// ========================================
// CREATE KYC
// ========================================

router.post(
    "/aadhaar",

    kycDocumentUpload.fields([
        {
            name: "frontDocument",
            maxCount: 1
        },
        {
            name: "backDocument",
            maxCount: 1
        }
    ]),

    validateRequest(createKycSchema),

    createKyc
);


// ========================================
// UPDATE KYC
// ========================================

router.patch(
    "/aadhaar",

    kycDocumentUpload.fields([
        {
            name: "frontDocument",
            maxCount: 1
        },
        {
            name: "backDocument",
            maxCount: 1
        }
    ]),

    validateRequest(updateKycSchema),

    updateKyc
);


// ========================================
// DELETE KYC
// ========================================

router.delete(
    "/aadhaar",
    deleteKyc
);


export default router;