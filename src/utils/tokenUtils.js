
import crypto from "crypto";
import jwt from "jsonwebtoken";

export const generateAccessToken = (user, sessionId) => {
    return jwt.sign(
        {
            sub: user._id.toString(),
            role: user.role,
            sid: sessionId.toString()
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "15m",
            issuer: "shieldforce",
            audience: "shieldforce-users"
        }
    );
};

export const generateRefreshToken = () => {
    return crypto.randomBytes(64).toString("hex");
};

export const hashRefreshToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};
