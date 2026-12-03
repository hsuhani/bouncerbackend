import logger from "../utils/logger.js";

const errorHandler = (err, req, res, next) => {
    if (res.headersSent) return next(err);

    let statusCode = Number(err.statusCode || err.status) || 500;
    let message = err.message || "Internal server error";

    if (err.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON request body";
    } else if (err.type === "entity.too.large") {
        statusCode = 413;
        message = "Request body is too large";
    } else if (err.code === 11000) {
        statusCode = 409;
        message = "A record with this information already exists";
    } else if (err.name === "ValidationError") {
        statusCode = 400;
        message = "Validation failed";
    } else if (err.name === "CastError") {
        statusCode = 400;
        message = "Invalid resource identifier";
    } else if (err.name === "MulterError") {
        statusCode = 400;
        message = err.code === "LIMIT_FILE_SIZE" ? "Uploaded file is too large" : "Invalid file upload";
    } else if (statusCode >= 500) {
        message = "Internal server error";
    }

    logger.error("Request failed", {
        method: req.method,
        path: req.path,
        statusCode,
        errorName: err.name,
        // Avoid logging request bodies, tokens, OTPs, passwords, or provider URLs.
        ...(process.env.NODE_ENV !== "production" ? { detail: err.message } : {})
    });

    return res.status(statusCode).json({
        success: false,
        message,
        ...(statusCode === 400 && err.name === "ZodError" ? {
            errors: err.issues.map(issue => ({ field: issue.path.join("."), message: issue.message }))
        } : {})
    });
};

export default errorHandler;
