import path from "path";

import User from "../models/userModel.js";

import BouncerProfile from "../models/bouncerProfileModel.js";

import Certification from "../models/certificationModel.js";

import {
    uploadToCloudinary,
    deleteFromCloudinary,
    getPrivateDownloadUrl,
    generateAssetId
} from "../services/cloudinaryService.js";



// Validate file signatures as well as filename/MIME metadata (which clients can spoof).
const hasValidFileSignature = file => {
    if (!file?.buffer || file.buffer.length < 8) return false;
    const b = file.buffer;
    if (file.mimetype === "application/pdf") return b.subarray(0, 5).toString("ascii") === "%PDF-";
    if (file.mimetype === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    if (file.mimetype === "image/png") return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (file.mimetype === "image/webp") return b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP";
    return false;
};

// Get or create Bouncer profile
const getOrCreateProfile = async (userId) => {

    const profile = await BouncerProfile.findOneAndUpdate(
        { userId },

        {
            $setOnInsert: { userId }
        },

        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
            runValidators: true
        }
    );

    return profile;
};


// Recommended security skills
const recommendedSkills = [
    "VIP Protection",
    "Crowd Management",
    "Access Control",
    "Event Security",
    "Conflict De-escalation",
    "Emergency Response",
    "Surveillance",
    "Team Leadership",
    "Communication",
    "Risk Assessment",
    "Nightclub Security",
    "Hotel Security",
    "Personal Security"
];


// Helper for optional dates
const parseOptionalDate = (value) => {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return false;
    }

    return date;
};


// Common response error
const sendNotFound = (res, message) => {
    return res.status(404).json({
        success: false,
        message
    });
};


// ========================================
// 1. GET MY BOUNCER PROFILE
// ========================================

export const getMyProfile = async (req, res, next) => {

    try {

        const profile = await getOrCreateProfile(
            req.user._id
        );

        await profile.populate(
            "userId",
            "fullName email phone"
        );

        return res.status(200).json({

            success: true,

            message: "Bouncer profile fetched successfully",

            data: profile

        });

    } catch (error) {

        next(error);

    }
};


// ========================================
// 2. UPDATE BASIC PROFILE
// ========================================

export const updateMyProfile = async (req, res, next) => {

    try {

        const userId = req.user._id;

        const {
            fullName,
            ...profileData
        } = req.body;


        // Update existing User model
        if (fullName !== undefined) {

            await User.findByIdAndUpdate(

                userId,

                { fullName },

                {
                    runValidators: true
                }

            );

        }


        // Update Bouncer profile
        const profile = await BouncerProfile.findOneAndUpdate(

            { userId },

            {
                $set: profileData,

                $setOnInsert: {
                    userId
                }
            },

            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }

        );


        await profile.populate(
            "userId",
            "fullName email phone"
        );


        return res.status(200).json({

            success: true,

            message: "Bouncer profile updated successfully",

            data: {
                user: {
                    id: profile.userId._id,
                    fullName: profile.userId.fullName,
                    email: profile.userId.email,
                    phone: profile.userId.phone
                },

                profile
            }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 3. PROFILE PREVIEW
// ========================================

export const getProfilePreview = async (req, res, next) => {

    try {

        const userId = req.user._id;

        const profile = await BouncerProfile.findOne({
            userId
        }).populate("userId", "fullName");

        if (!profile) {

            return sendNotFound(
                res,
                "Bouncer profile not found"
            );

        }


        const certifications = await Certification.find({
            userId
        }).sort({ createdAt: -1 });


        // Only professional information
        const preview = {

            fullName: profile.userId.fullName,

            profilePhoto: profile.profilePhoto,

            professionalHeadline: profile.professionalHeadline,

            city: profile.city,

            state: profile.state,

            totalYearsExperience: profile.totalYearsExperience,

            professionalSummary: profile.professionalSummary,

            skills: profile.skills,

            workExperience: profile.workExperience,

            certifications: certifications.map(item => ({

                _id: item._id,

                certificationName: item.certificationName,

                issuingOrganization: item.issuingOrganization,

                issueDate: item.issueDate,

                expiryDate: item.expiryDate,

                documentUploaded: Boolean(item.document?.publicId)

            }))

        };


        return res.status(200).json({

            success: true,

            message: "Profile preview fetched successfully",

            data: preview

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 4. GET WORK EXPERIENCE
// ========================================

export const getExperience = async (req, res, next) => {

    try {

        const profile = await getOrCreateProfile(
            req.user._id
        );

        return res.status(200).json({

            success: true,

            message: "Work experience fetched successfully",

            data: profile.workExperience

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 5. ADD WORK EXPERIENCE
// ========================================

export const addExperience = async (req, res, next) => {

    try {

        const profile = await getOrCreateProfile(
            req.user._id
        );

        const data = {
            ...req.body,

            endDate: req.body.currentlyWorkingHere
                ? null
                : req.body.endDate
        };


        profile.workExperience.push(data);

        await profile.save();


        return res.status(201).json({

            success: true,

            message: "Work experience added successfully",

            data: profile.workExperience

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 6. UPDATE WORK EXPERIENCE
// ========================================

export const updateExperience = async (req, res, next) => {

    try {

        const profile = await BouncerProfile.findOne({
            userId: req.user._id
        });

        if (!profile) {

            return sendNotFound(
                res,
                "Bouncer profile not found"
            );

        }


        const experience = profile.workExperience.id(
            req.params.experienceId
        );

        if (!experience) {

            return sendNotFound(
                res,
                "Work experience not found"
            );

        }


        const allowedFields = [

            "companyName",
            "venueName",
            "jobPosition",
            "workLocation",
            "startDate",
            "endDate",
            "currentlyWorkingHere",
            "responsibilities",
            "description"

        ];


        allowedFields.forEach(field => {

            if (req.body[field] !== undefined) {

                experience[field] = req.body[field];

            }

        });


        if (experience.currentlyWorkingHere) {

            experience.endDate = null;

        } else if (!experience.endDate) {

            return res.status(400).json({

                success: false,

                message: "End date is required"

            });

        }


        if (
            experience.endDate &&
            experience.endDate < experience.startDate
        ) {

            return res.status(400).json({

                success: false,

                message: "End date cannot be before start date"

            });

        }


        await profile.save();


        return res.status(200).json({

            success: true,

            message: "Work experience updated successfully",

            data: experience

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 7. DELETE WORK EXPERIENCE
// ========================================

export const deleteExperience = async (req, res, next) => {

    try {

        const profile = await BouncerProfile.findOne({
            userId: req.user._id
        });

        if (!profile) {

            return sendNotFound(
                res,
                "Bouncer profile not found"
            );

        }


        const experience = profile.workExperience.id(
            req.params.experienceId
        );

        if (!experience) {

            return sendNotFound(
                res,
                "Work experience not found"
            );

        }


        experience.deleteOne();

        await profile.save();


        return res.status(200).json({

            success: true,

            message: "Work experience deleted successfully",

            data: profile.workExperience

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 8. GET RECOMMENDED SKILLS
// ========================================

export const getSkills = async (req, res) => {

    return res.status(200).json({

        success: true,

        message: "Security skills fetched successfully",

        data: recommendedSkills

    });

};


// ========================================
// 9. UPDATE SELECTED SKILLS
// ========================================

export const updateSkills = async (req, res, next) => {

    try {

        const skills = [
            ...new Map(

                req.body.skills.map(skill => [

                    skill.toLowerCase(),

                    skill

                ])

            ).values()
        ];


        const profile = await BouncerProfile.findOneAndUpdate(

            { userId: req.user._id },

            {
                $set: { skills },

                $setOnInsert: {
                    userId: req.user._id
                }
            },

            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }

        );


        return res.status(200).json({

            success: true,

            message: "Security skills updated successfully",

            data: profile.skills

        });

    } catch (error) {

        next(error);

    }

};

// ========================================
// 10. GET CERTIFICATIONS
// ========================================

export const getCertifications = async (req, res, next) => {

    try {

        const certifications = await Certification.find({

            userId: req.user._id

        }).sort({ createdAt: -1 });


        const data = certifications.map(item => ({

            _id: item._id,

            certificationName: item.certificationName,

            issuingOrganization: item.issuingOrganization,

            issueDate: item.issueDate,

            expiryDate: item.expiryDate,

            documentUploaded: Boolean(item.document?.publicId),

            originalFileName: item.document?.originalName,

            createdAt: item.createdAt

        }));


        return res.status(200).json({

            success: true,

            message: "Certifications fetched successfully",

            data

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 11. ADD CERTIFICATION
// ========================================

export const addCertification = async (req, res, next) => {

    let uploadedAsset = null;

    try {

        const userId = req.user._id;

        const {
            certificationName,
            issuingOrganization,
            issueDate,
            expiryDate
        } = req.body;


        if (
            !certificationName?.trim() ||
            !issuingOrganization?.trim()
        ) {

            return res.status(400).json({

                success: false,

                message: "Certification name and issuing organization are required"

            });

        }


        if (!req.file) {

            return res.status(400).json({

                success: false,

                message: "Please upload certificate document"

            });

        }


        if (!hasValidFileSignature(req.file)) {
            return res.status(400).json({
                success: false,
                message: "File content does not match an allowed PDF or image format"
            });
        }

        const issue = parseOptionalDate(issueDate);

        const expiry = parseOptionalDate(expiryDate);


        if (issue === false || expiry === false) {

            return res.status(400).json({

                success: false,

                message: "Invalid certification date"

            });

        }


        if (issue && expiry && expiry < issue) {

            return res.status(400).json({

                success: false,

                message: "Expiry date cannot be before issue date"

            });

        }


        const extension = path.extname(
            req.file.originalname
        ).toLowerCase();


        // Upload certificate to Cloudinary
        uploadedAsset = await uploadToCloudinary(

            req.file.buffer,

            {
                resource_type: "raw",

                type: "authenticated",

                public_id:
                    `shieldforce/certifications/${userId}/${generateAssetId()}${extension}`,

                overwrite: false

            }

        );


        // Save certificate details in MongoDB
        const certification = await Certification.create({

            userId,

            certificationName: certificationName.trim(),

            issuingOrganization: issuingOrganization.trim(),

            issueDate: issue,

            expiryDate: expiry,

            document: {

                publicId: uploadedAsset.public_id,

                resourceType: "raw",

                deliveryType: "authenticated",

                format: uploadedAsset.format || extension.slice(1),

                originalName: req.file.originalname,

                bytes: uploadedAsset.bytes

            }

        });


        return res.status(201).json({

            success: true,

            message: "Certification uploaded successfully",

            data: {

                _id: certification._id,

                certificationName: certification.certificationName,

                issuingOrganization: certification.issuingOrganization,

                issueDate: certification.issueDate,

                expiryDate: certification.expiryDate,

                documentUploaded: true

            }

        });

    } catch (error) {

        // If MongoDB save fails, remove newly uploaded Cloudinary file
        if (uploadedAsset?.public_id) {

            try {

                await deleteFromCloudinary(
                    uploadedAsset.public_id,
                    "raw",
                    "authenticated"
                );

            } catch (cleanupError) {

                console.error(
                    "Cloudinary cleanup failed:",
                    cleanupError.message
                );

            }

        }

        next(error);

    }

};


// ========================================
// 12. UPDATE CERTIFICATION
// ========================================

export const updateCertification = async (req, res, next) => {

    let newAsset = null;

    try {

        const certification = await Certification.findOne({

            _id: req.params.certificationId,

            userId: req.user._id

        });


        if (!certification) {

            return sendNotFound(
                res,
                "Certification not found"
            );

        }


        const {
            certificationName,
            issuingOrganization,
            issueDate,
            expiryDate
        } = req.body;


        if (certificationName !== undefined) {

            if (!certificationName.trim()) {

                return res.status(400).json({

                    success: false,

                    message: "Certification name cannot be empty"

                });

            }

            certification.certificationName = certificationName.trim();

        }


        if (issuingOrganization !== undefined) {

            if (!issuingOrganization.trim()) {

                return res.status(400).json({

                    success: false,

                    message: "Issuing organization cannot be empty"

                });

            }

            certification.issuingOrganization = issuingOrganization.trim();

        }


        if (issueDate !== undefined) {

            const issue = parseOptionalDate(issueDate);

            if (issue === false) {

                return res.status(400).json({

                    success: false,

                    message: "Invalid issue date"

                });

            }

            certification.issueDate = issue;

        }


        if (expiryDate !== undefined) {

            const expiry = parseOptionalDate(expiryDate);

            if (expiry === false) {

                return res.status(400).json({

                    success: false,

                    message: "Invalid expiry date"

                });

            }

            certification.expiryDate = expiry;

        }


        if (
            certification.issueDate &&
            certification.expiryDate &&
            certification.expiryDate < certification.issueDate
        ) {

            return res.status(400).json({

                success: false,

                message: "Expiry date cannot be before issue date"

            });

        }


        const oldPublicId = certification.document.publicId;


        // Optional new certificate upload
        if (req.file) {

            if (req.file && !hasValidFileSignature(req.file)) {
            return res.status(400).json({
                success: false,
                message: "File content does not match an allowed PDF or image format"
            });
        }

        const extension = path.extname(
                req.file.originalname
            ).toLowerCase();


            newAsset = await uploadToCloudinary(

                req.file.buffer,

                {
                    resource_type: "raw",

                    type: "authenticated",

                    public_id:
                        `shieldforce/certifications/${req.user._id}/${generateAssetId()}${extension}`,

                    overwrite: false

                }

            );


            certification.document = {

                publicId: newAsset.public_id,

                resourceType: "raw",

                deliveryType: "authenticated",

                format: newAsset.format || extension.slice(1),

                originalName: req.file.originalname,

                bytes: newAsset.bytes

            };

        }


        await certification.save();


        // Delete old document only after successful DB update
        if (newAsset && oldPublicId) {

            try {

                await deleteFromCloudinary(
                    oldPublicId,
                    "raw",
                    "authenticated"
                );

            } catch (cleanupError) {

                console.error(
                    "Old certificate cleanup failed:",
                    cleanupError.message
                );

            }

        }


        return res.status(200).json({

            success: true,

            message: "Certification updated successfully",

            data: {

                _id: certification._id,

                certificationName: certification.certificationName,

                issuingOrganization: certification.issuingOrganization,

                documentUploaded: Boolean(certification.document.publicId)

            }

        });

    } catch (error) {

        if (newAsset?.public_id) {

            try {

                await deleteFromCloudinary(
                    newAsset.public_id,
                    "raw",
                    "authenticated"
                );

            } catch (cleanupError) {

                console.error(
                    "New certificate cleanup failed:",
                    cleanupError.message
                );

            }

        }

        next(error);

    }

};


// ========================================
// 13. DELETE CERTIFICATION
// ========================================

export const deleteCertification = async (req, res, next) => {

    try {

        const certification = await Certification.findOne({

            _id: req.params.certificationId,

            userId: req.user._id

        });


        if (!certification) {

            return sendNotFound(
                res,
                "Certification not found"
            );

        }


        await deleteFromCloudinary(

            certification.document.publicId,

            certification.document.resourceType,

            certification.document.deliveryType

        );


        await certification.deleteOne();


        return res.status(200).json({

            success: true,

            message: "Certification and uploaded document deleted successfully"

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 14. GET CERTIFICATE DOWNLOAD URL
// ========================================

export const getCertificationDownloadUrl = async (req, res, next) => {

    try {

        const certification = await Certification.findOne({

            _id: req.params.certificationId,

            userId: req.user._id

        });


        if (!certification) {

            return sendNotFound(
                res,
                "Certification not found"
            );

        }


        const downloadUrl = getPrivateDownloadUrl(

            certification.document.publicId,

            certification.document.format

        );


        return res.status(200).json({

            success: true,

            message: "Secure document URL generated successfully",

            data: {

                downloadUrl,

                expiresInSeconds: 300

            }

        });

    } catch (error) {

        next(error);

    }

};

// ========================================
// 15. UPLOAD / CHANGE PROFILE PHOTO
// ========================================

export const uploadPhoto = async (req, res, next) => {

    let uploadedAsset = null;

    try {

        if (!req.file) {

            return res.status(400).json({

                success: false,

                message: "Please select a profile photo"

            });

        }


        if (!hasValidFileSignature(req.file) || !req.file.mimetype.startsWith("image/")) {
            return res.status(400).json({
                success: false,
                message: "Invalid profile photo content"
            });
        }

        const profile = await getOrCreateProfile(
            req.user._id
        );


        // Upload image to Cloudinary
        uploadedAsset = await uploadToCloudinary(

            req.file.buffer,

            {
                resource_type: "image",

                folder: "shieldforce/profile-photos",

                public_id: `${req.user._id}_${generateAssetId()}`,

                overwrite: false

            }

        );


        const oldPublicId = profile.profilePhoto?.publicId;


        profile.profilePhoto = {

            url: uploadedAsset.secure_url,

            publicId: uploadedAsset.public_id

        };


        await profile.save();


        // Delete previous image after successful update
        if (oldPublicId) {

            try {

                await deleteFromCloudinary(
                    oldPublicId,
                    "image",
                    "upload"
                );

            } catch (cleanupError) {

                console.error(
                    "Old photo cleanup failed:",
                    cleanupError.message
                );

            }

        }


        return res.status(200).json({

            success: true,

            message: "Profile photo uploaded successfully",

            data: {

                profilePhoto: profile.profilePhoto

            }

        });

    } catch (error) {

        // Cleanup new file if profile update fails
        if (uploadedAsset?.public_id) {

            try {

                await deleteFromCloudinary(
                    uploadedAsset.public_id,
                    "image",
                    "upload"
                );

            } catch (cleanupError) {

                console.error(
                    "Photo cleanup failed:",
                    cleanupError.message
                );

            }

        }

        next(error);

    }

};


// ========================================
// 16. DELETE PROFILE PHOTO
// ========================================

export const deletePhoto = async (req, res, next) => {

    try {

        const profile = await BouncerProfile.findOne({
            userId: req.user._id
        });

        if (!profile || !profile.profilePhoto?.publicId) {

            return sendNotFound(
                res,
                "Profile photo not found"
            );

        }


        // Delete photo from Cloudinary
        await deleteFromCloudinary(

            profile.profilePhoto.publicId,

            "image",

            "upload"

        );


        // Remove photo reference from MongoDB
        profile.profilePhoto = {

            url: null,

            publicId: null

        };


        await profile.save();


        return res.status(200).json({

            success: true,

            message: "Profile photo deleted successfully"

        });

    } catch (error) {

        next(error);

    }

};