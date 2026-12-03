import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";

import allowRoles from "../middleware/roleMiddleware.js";

import { validateRequest } from "../middleware/validateRequest.js";

import {
    updateProfileSchema,
    addExperienceSchema,
    updateExperienceSchema,
    updateSkillsSchema
} from "../middleware/bouncerProfileValidation.js";

import {
    profilePhotoUpload,
    certificateUpload
} from "../middleware/profileUpload.js";

import {
    getMyProfile,
    updateMyProfile,
    getProfilePreview,

    getExperience,
    addExperience,
    updateExperience,
    deleteExperience,

    getSkills,
    updateSkills,

    getCertifications,
    addCertification,
    updateCertification,
    deleteCertification,
    getCertificationDownloadUrl,

    uploadPhoto,
    deletePhoto

} from "../controllers/bouncerProfileController.js";


const router = express.Router();


// ========================================
// AUTHENTICATION + BOUNCER ROLE
// ========================================

router.use(authMiddleware);

router.use(allowRoles("BOUNCER"));


// ========================================
// BASIC PROFILE
// ========================================

router.get(
    "/profile",
    getMyProfile
);

router.patch(
    "/profile",
    validateRequest(updateProfileSchema),
    updateMyProfile
);

router.get(
    "/profile/preview",
    getProfilePreview
);


// ========================================
// WORK EXPERIENCE
// ========================================

router.get(
    "/profile/experience",
    getExperience
);

router.post(
    "/profile/experience",
    validateRequest(addExperienceSchema),
    addExperience
);

router.patch(
    "/profile/experience/:experienceId",
    validateRequest(updateExperienceSchema),
    updateExperience
);

router.delete(
    "/profile/experience/:experienceId",
    deleteExperience
);


// ========================================
// SECURITY SKILLS
// ========================================

router.get(
    "/profile/skills",
    getSkills
);

router.put(
    "/profile/skills",
    validateRequest(updateSkillsSchema),
    updateSkills
);


// ========================================
// CERTIFICATIONS
// ========================================

router.get(
    "/profile/certifications",
    getCertifications
);

router.post(
    "/profile/certifications",
    certificateUpload.single("certificateFile"),
    addCertification
);

router.patch(
    "/profile/certifications/:certificationId",
    certificateUpload.single("certificateFile"),
    updateCertification
);

router.delete(
    "/profile/certifications/:certificationId",
    deleteCertification
);

router.get(
    "/profile/certifications/:certificationId/download",
    getCertificationDownloadUrl
);


// ========================================
// PROFILE PHOTO
// ========================================

router.post(
    "/profile/photo",
    profilePhotoUpload.single("profilePhoto"),
    uploadPhoto
);

router.delete(
    "/profile/photo",
    deletePhoto
);


export default router;