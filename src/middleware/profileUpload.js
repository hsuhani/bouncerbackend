import multer from "multer";
import path from "path";


// Allowed profile image formats
const photoFormats = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp"
};


// Allowed certificate formats
const certificateFormats = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png"
};


// File validation helper
const createFileFilter = (allowedFormats) => {

    return (req, file, cb) => {

        const extension = path.extname(
            file.originalname
        ).toLowerCase();

        const expectedMime = allowedFormats[extension];

        if (!expectedMime || expectedMime !== file.mimetype) {

            const error = new Error(
                "Invalid file format"
            );

            error.statusCode = 400;

            return cb(error);
        }

        cb(null, true);
    };
};


// Memory storage
const storage = multer.memoryStorage();


// Profile photo upload
export const profilePhotoUpload = multer({

    storage,

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },

    fileFilter: createFileFilter(photoFormats)

});


// Certification upload
export const certificateUpload = multer({

    storage,

    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1
    },

    fileFilter: createFileFilter(certificateFormats)

});

// ========================================
// KYC DOCUMENT UPLOAD
// ========================================

// Aadhaar Front/Back allowed formats
const kycDocumentFormats = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp"
};


// KYC Upload Middleware
export const kycDocumentUpload = multer({

    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 2
    },

    fileFilter: createFileFilter(kycDocumentFormats)

});