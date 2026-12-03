
import Kyc from "../models/kycModel.js";

import {
    uploadToCloudinary,
    deleteFromCloudinary,
    getPrivateAssetUrl,
    generateAssetId
} from "../services/cloudinaryService.js";


// ========================================
// COMMON HELPERS
// ========================================

const aadhaarRegex = /^[2-9]\d{11}$/;


// Check actual image signature
const isValidImageContent = (file) => {

    const buffer = file.buffer;

    if (!buffer || buffer.length < 12) {
        return false;
    }

    // JPEG signature
    if (file.mimetype === "image/jpeg") {
        return (
            buffer[0] === 0xFF &&
            buffer[1] === 0xD8 &&
            buffer[2] === 0xFF
        );
    }

    // PNG signature
    if (file.mimetype === "image/png") {
        return buffer
            .subarray(0, 8)
            .equals(
                Buffer.from([
                    0x89, 0x50, 0x4E, 0x47,
                    0x0D, 0x0A, 0x1A, 0x0A
                ])
            );
    }

    // WEBP signature
    if (file.mimetype === "image/webp") {
        return (
            buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP"
        );
    }

    return false;
};


// Upload Aadhaar document to Cloudinary
const uploadAadhaarDocument = async (
    file,
    userId,
    side
) => {

    const asset = await uploadToCloudinary(

        file.buffer,

        {
            resource_type: "image",

            type: "authenticated",

            folder: `shieldforce/kyc/${userId}`,

            public_id: `aadhaar-${side}-${generateAssetId()}`,

            overwrite: false
        }

    );


    return {

        publicId: asset.public_id,

        resourceType: "image",

        deliveryType: "authenticated",

        format: asset.format,

        originalName: file.originalname,

        bytes: asset.bytes

    };

};


// Delete uploaded assets safely
const cleanupAssets = async (assets) => {

    for (const asset of assets) {

        if (!asset?.publicId) continue;

        try {

            await deleteFromCloudinary(
                asset.publicId,
                asset.resourceType,
                asset.deliveryType
            );

        } catch (error) {

            console.error(
                "KYC Cloudinary cleanup failed:",
                error.message
            );

        }

    }

};


// Get files from Multer
const getKycFiles = (req) => {

    return {

        front: req.files?.frontDocument?.[0],

        back: req.files?.backDocument?.[0]

    };

};


// ========================================
// GET BOUNCER KYC
// GET /api/bouncer/kyc/aadhaar
// ========================================

export const getKyc = async (req, res, next) => {

    try {

        const kyc = await Kyc.findOne({

            userId: req.user._id

        });


        if (!kyc) {

            return res.status(404).json({

                success: false,

                message: "Aadhaar details not found"

            });

        }


        // Generate temporary URLs
        const frontUrl = getPrivateAssetUrl(

            kyc.frontDocument.publicId,

            kyc.frontDocument.format,

            "image",

            "authenticated"

        );


        const backUrl = getPrivateAssetUrl(

            kyc.backDocument.publicId,

            kyc.backDocument.format,

            "image",

            "authenticated"

        );


        return res.status(200).json({

            success: true,

            message: "Aadhaar details fetched successfully",

            data: {

                _id: kyc._id,

                documentType: kyc.documentType,

                maskedAadhaarNumber:
                    `XXXX XXXX ${kyc.aadhaarLast4}`,

                aadhaarFormatValid: true,

                frontDocument: {

                    originalName:
                        kyc.frontDocument.originalName,

                    viewUrl: frontUrl

                },

                backDocument: {

                    originalName:
                        kyc.backDocument.originalName,

                    viewUrl: backUrl

                },

                createdAt: kyc.createdAt,

                updatedAt: kyc.updatedAt,

                urlExpiresInSeconds: 300

            }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
//  CREATE BOUNCER KYC
// POST /api/bouncer/kyc/aadhaar
// ========================================

export const createKyc = async (req, res, next) => {

    const uploadedAssets = [];

    try {

        const userId = req.user._id;

        const { aadhaarNumber } = req.body;

        const { front, back } = getKycFiles(req);


        // Regex validation
        if (!aadhaarRegex.test(aadhaarNumber || "")) {

            return res.status(400).json({

                success: false,

                message: "Enter a valid 12-digit Aadhaar format"

            });

        }


        // Both documents required
        if (!front || !back) {

            return res.status(400).json({

                success: false,

                message: "Aadhaar front and back documents are required"

            });

        }


        // Actual file signature check
        if (
            !isValidImageContent(front) ||
            !isValidImageContent(back)
        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid image content. Upload valid JPG, PNG or WEBP images"

            });

        }


        // Check existing KYC
        const existingKyc = await Kyc.findOne({

            userId

        });


        if (existingKyc) {

            return res.status(409).json({

                success: false,

                message: "Aadhaar details already exist. Use update API"

            });

        }


        // Upload front document
        const frontDocument = await uploadAadhaarDocument(
            front,
            userId,
            "front"
        );

        uploadedAssets.push(frontDocument);


        // Upload back document
        const backDocument = await uploadAadhaarDocument(
            back,
            userId,
            "back"
        );

        uploadedAssets.push(backDocument);


        // Save only last four digits
        const kyc = await Kyc.create({

            userId,

            documentType: "AADHAAR",

            aadhaarLast4: aadhaarNumber.slice(-4),

            frontDocument,

            backDocument

        });


        return res.status(201).json({

            success: true,

            message: "Aadhaar format accepted and documents uploaded successfully",

            data: {

                _id: kyc._id,

                documentType: kyc.documentType,

                maskedAadhaarNumber:
                    `XXXX XXXX ${kyc.aadhaarLast4}`,

                aadhaarFormatValid: true,

                frontDocumentUploaded: true,

                backDocumentUploaded: true

            }

        });

    } catch (error) {

        // Remove uploaded files if database operation fails
        await cleanupAssets(uploadedAssets);

        next(error);

    }

};


// ========================================
//  UPDATE BOUNCER KYC
// PATCH /api/bouncer/kyc/aadhaar
// ========================================

export const updateKyc = async (req, res, next) => {

    const newAssets = [];

    try {

        const userId = req.user._id;

        const { aadhaarNumber } = req.body;

        const { front, back } = getKycFiles(req);


        const kyc = await Kyc.findOne({

            userId

        });


        if (!kyc) {

            return res.status(404).json({

                success: false,

                message: "Aadhaar details not found"

            });

        }


        // At least one update required
        if (
            aadhaarNumber === undefined &&
            !front &&
            !back
        ) {

            return res.status(400).json({

                success: false,

                message: "Provide Aadhaar number or document to update"

            });

        }


        // If Aadhaar number changes, both new documents are required
        if (aadhaarNumber !== undefined) {

            if (!aadhaarRegex.test(aadhaarNumber)) {

                return res.status(400).json({

                    success: false,

                    message: "Enter a valid 12-digit Aadhaar format"

                });

            }

            if (!front || !back) {

                return res.status(400).json({

                    success: false,

                    message: "Upload both new documents when updating Aadhaar number"

                });

            }

        }


        // Validate uploaded files
        if (
            (front && !isValidImageContent(front)) ||
            (back && !isValidImageContent(back))
        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid image content"

            });

        }


        const oldAssets = [];


        // Replace front document if supplied
        if (front) {

            const newFront = await uploadAadhaarDocument(
                front,
                userId,
                "front"
            );

            newAssets.push(newFront);

            oldAssets.push(kyc.frontDocument);

            kyc.frontDocument = newFront;

        }


        // Replace back document if supplied
        if (back) {

            const newBack = await uploadAadhaarDocument(
                back,
                userId,
                "back"
            );

            newAssets.push(newBack);

            oldAssets.push(kyc.backDocument);

            kyc.backDocument = newBack;

        }


        // Update masked Aadhaar digits
        if (aadhaarNumber !== undefined) {

            kyc.aadhaarLast4 = aadhaarNumber.slice(-4);

        }


        // Save MongoDB changes
        await kyc.save();


        // Delete old Cloudinary files after successful save
        await cleanupAssets(oldAssets);


        return res.status(200).json({

            success: true,

            message: "Aadhaar details updated successfully",

            data: {

                _id: kyc._id,

                maskedAadhaarNumber:
                    `XXXX XXXX ${kyc.aadhaarLast4}`,

                aadhaarFormatValid: true,

                frontDocumentUploaded: true,

                backDocumentUploaded: true

            }

        });

    } catch (error) {

        // Remove newly uploaded assets if update fails
        await cleanupAssets(newAssets);

        next(error);

    }

};


// ========================================
//  DELETE BOUNCER KYC
// DELETE /api/bouncer/kyc/aadhaar
// ========================================

export const deleteKyc = async (req, res, next) => {

    try {

        const kyc = await Kyc.findOne({

            userId: req.user._id

        });


        if (!kyc) {

            return res.status(404).json({

                success: false,

                message: "Aadhaar details not found"

            });

        }


        // Delete front document
        await deleteFromCloudinary(

            kyc.frontDocument.publicId,

            "image",

            "authenticated"

        );


        // Delete back document
        await deleteFromCloudinary(

            kyc.backDocument.publicId,

            "image",

            "authenticated"

        );


        // Delete MongoDB record
        await kyc.deleteOne();


        return res.status(200).json({

            success: true,

            message: "Aadhaar details and documents deleted successfully"

        });

    } catch (error) {

        next(error);

    }

};
