import { randomUUID } from "crypto";
import cloudinary from "../config/cloudinary.js";


// Check Cloudinary credentials
const checkCloudinaryConfig = () => {
    const {
        CLOUDINARY_CLOUD_NAME,
        CLOUDINARY_API_KEY,
        CLOUDINARY_API_SECRET
    } = process.env;

    if (
        !CLOUDINARY_CLOUD_NAME ||
        !CLOUDINARY_API_KEY ||
        !CLOUDINARY_API_SECRET
    ) {
        throw new Error("Cloudinary credentials are missing");
    }
};


// Upload buffer to Cloudinary
export const uploadToCloudinary = (
    fileBuffer,
    options
) => {
    checkCloudinaryConfig();

    return new Promise((resolve, reject) => {

        const uploadStream = cloudinary.uploader.upload_stream(
            options,
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        uploadStream.end(fileBuffer);
    });
};


// Delete Cloudinary asset
export const deleteFromCloudinary = async (
    publicId,
    resourceType = "image",
    deliveryType = "upload"
) => {
    checkCloudinaryConfig();

    if (!publicId) return;

    const result = await cloudinary.uploader.destroy(
        publicId,
        {
            resource_type: resourceType,
            type: deliveryType,
            invalidate: true
        }
    );

    if (result.result !== "ok" && result.result !== "not found") {
        throw new Error("Unable to delete Cloudinary asset");
    }

    return result;
};


// Generate temporary secure certificate download URL
export const getPrivateDownloadUrl = (
    publicId,
    format
) => {
    checkCloudinaryConfig();

    const expiresAt = Math.floor(Date.now() / 1000) + 300;

    return cloudinary.utils.private_download_url(
        publicId,
        format,
        {
            resource_type: "raw",
            type: "authenticated",
            expires_at: expiresAt,
            attachment: true
        }
    );
};

// ========================================
// GENERATE PRIVATE IMAGE VIEW URL
// ========================================

export const getPrivateAssetUrl = (
    publicId,
    format,
    resourceType = "image",
    deliveryType = "authenticated"
) => {

    checkCloudinaryConfig();

    const expiresAt = Math.floor(Date.now() / 1000) + 300;

    return cloudinary.utils.private_download_url(

        publicId,

        format,

        {
            resource_type: resourceType,

            type: deliveryType,

            expires_at: expiresAt,

            attachment: false
        }

    );

};


// Generate unique asset ID
export const generateAssetId = () => randomUUID();