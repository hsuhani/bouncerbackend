
const required = [
    "MONGODB_URI",
    "JWT_SECRET",
    "TWO_FACTOR_API_KEY",
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET"
];

export const validateEnv = () => {
    // Check required environment variables
    const missing = required.filter(
        key => !process.env[key]?.trim()
    );

    if (missing.length) {
        throw new Error(
            `Missing required environment variables: ${missing.join(", ")}`
        );
    }

    // Validate JWT secret
    if (process.env.JWT_SECRET.length < 32) {
        throw new Error(
            "JWT_SECRET must contain at least 32 characters"
        );
    }

    // Validate cookie configuration
    const sameSite = (
        process.env.COOKIE_SAME_SITE || "lax"
    ).toLowerCase();

    if (!["lax", "strict", "none"].includes(sameSite)) {
        throw new Error(
            "COOKIE_SAME_SITE must be lax, strict, or none"
        );
    }

    if (
        sameSite === "none" &&
        process.env.NODE_ENV !== "production"
    ) {
        throw new Error(
            "COOKIE_SAME_SITE=none requires a secure HTTPS deployment"
        );
    }

    // Validate server port
    const port = Number(process.env.PORT || 5080);

    if (
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535
    ) {
        throw new Error("PORT must be a valid TCP port");
    }

    // CLIENT_URL is not required for native Flutter apps.
};
