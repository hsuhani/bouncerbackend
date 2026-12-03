
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import RefreshSession from "../models/refreshSessionModel.js";
import logger from "../utils/logger.js";

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token required"
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(token, process.env.JWT_SECRET, {
            issuer: "shieldforce",
            audience: "shieldforce-users"
        });

        // Check whether this login session is still active
        const session = await RefreshSession.findOne({
            _id: decoded.sid,
            user: decoded.sub,
            revokedAt: null,
            expiresAt: { $gt: new Date() }
        });

        if (!session) {
            return res.status(401).json({
                success: false,
                message: "Session expired or revoked. Please log in again."
            });
        }

        const user = await User.findById(decoded.sub).select(
            "_id fullName email phone role isPhoneVerified isActive"
        );

        if (!user || !user.isActive || !user.isPhoneVerified) {
            return res.status(401).json({
                success: false,
                message: "Invalid or inactive account"
            });
        }

        req.user = user;
        req.authSessionId = session._id;

        next();

    } catch (error) {
        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError" || error.name === "NotBeforeError") {
            logger.warn("Authentication token rejected", { errorName: error.name });
            return res.status(401).json({
                success: false,
                message: "Invalid or expired authentication token"
            });
        }
        logger.error("Authentication middleware failed", { errorName: error.name, message: error.message });
        return next(error);
    }
};

export default authMiddleware;
