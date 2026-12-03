
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client();

export const verifyGoogleToken = async (idToken) => {
    if (!process.env.GOOGLE_CLIENT_ID) {
        const error = new Error("Google authentication is not configured");
        error.statusCode = 503;
        throw error;
    }

    if (!idToken) {
        const error = new Error("Google ID token is required");
        error.statusCode = 400;
        throw error;
    }

    try {
        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
            const error = new Error("Google account email is not verified");
            error.statusCode = 401;
            throw error;
        }

        return {
            googleId: payload.sub,
            email: payload.email.toLowerCase(),
            fullName: payload.name || "",
            picture: payload.picture || ""
        };

    } catch (error) {
        if (error.statusCode) throw error;

        const authError = new Error("Invalid or expired Google ID token");
        authError.statusCode = 401;
        throw authError;
    }
};
