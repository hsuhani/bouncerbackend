import {
    registerBouncer,
    registerRecruiter,
    loginUser,
    logoutUser,
    refreshUserTokens,
    updateRecruiterCompanyProfile,
    getRecruiterCompanyProfile,
   
} from "../services/authService.js";
import {
    googleAuthentication,
    completeGoogleRegistration
} from "../services/googleAuthService.js";

import {
    sendRegistrationOTP,
    verifyRegistrationOTP
} from "../services/otpService.js";

import {
    sendPasswordResetOTP,
    resetUserPassword
} from "../services/passwordResetService.js";


import logger from "../utils/logger.js";

const refreshCookieOptions = () => {
    const sameSite = (process.env.COOKIE_SAME_SITE || "lax").toLowerCase();
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production" || sameSite === "none",
        sameSite,
        path: "/api/auth",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {})
    };
};

const clearRefreshCookie = res => {
    const { maxAge, ...options } = refreshCookieOptions();
    res.clearCookie("shieldforce_refresh", options);
};

// ========================================
// REGISTER BOUNCER
// ========================================

export const register = async (req, res, next) => {
    try {
        const user = await registerBouncer(req.body);

        logger.info("Bouncer registration successful", {
            userId: user.id
        });

        return res.status(201).json({
            success: true,
            message: "Registration successful. Verify your phone to activate your account.",
            data: user
        });
    } catch (error) {
        next(error);
    }
};
export const recruiterRegister = async (req, res, next) => {
    try {
        const user = await registerRecruiter(req.body);

        return res.status(201).json({
            success: true,
            message: "Recruiter registration successful. Verify your phone.",
            data: user
        });
    } catch (error) {
        next(error);
    }
};
export const updateCompanyProfile = async (req, res, next) => {
    try {
        const profile = await updateRecruiterCompanyProfile(
            req.user._id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: "Company profile updated successfully",
            data: profile
        });

    } catch (error) {
        next(error);
    }
};
export const getCompanyProfile = async (req, res, next) => {
    try {
        const profile = await getRecruiterCompanyProfile(req.user._id);

        return res.status(200).json({
            success: true,
            data: profile
        });
    } catch (error) {
        next(error);
    }
};
// ========================================
// SEND REGISTRATION OTP
// ========================================

export const sendOTP = async (req, res, next) => {
    try {
        const result = await sendRegistrationOTP(req.body.phone);

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// VERIFY REGISTRATION OTP
// ========================================

export const verifyOTP = async (req, res, next) => {
    try {
        const result = await verifyRegistrationOTP(
            req.body.phone,
            req.body.otp
        );

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// BOUNCER LOGIN
// ========================================


export const login = async (req, res, next) => {
    try {
        const result = await loginUser(req.body);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            data: {
                accessToken: result.accessToken,
                refreshToken: result.refreshToken,
                tokenType: "Bearer",
                expiresIn: 900,
                refreshExpiresIn: 604800,
                user: result.user
            }
        });

    } catch (error) {
        next(error);
    }
};



// ========================================
// REFRESH ACCESS TOKEN
// ========================================





export const refreshToken = async (req, res, next) => {
    try {
        // Get refresh token from Authorization header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Refresh token required"
            });
        }

        const oldRefreshToken = authHeader.split(" ")[1];

        if (!oldRefreshToken) {
            return res.status(401).json({
                success: false,
                message: "Invalid refresh token"
            });
        }

        // Validate old token and generate new tokens
        const result = await refreshUserTokens(oldRefreshToken);

        return res.status(200).json({
            success: true,
            message: "Token refreshed successfully",
            data: {
                accessToken: result.accessToken,
                refreshToken: result.refreshToken,
                tokenType: "Bearer",
                expiresIn: 900,
                refreshExpiresIn: 604800
            }
        });

    } catch (error) {
        next(error);
    }
};



// ========================================
// BOUNCER LOGOUT
// ========================================

export const logout = async (req, res, next) => {
    try {
        await logoutUser(
        req.user._id,
        req.authSessionId
);

        clearRefreshCookie(res);

        return res.status(200).json({
            success: true,
            message: "Logged out successfully"
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// FORGOT PASSWORD
// ========================================

export const forgotPassword = async (req, res, next) => {
    try {
        const result = await sendPasswordResetOTP(req.body.phone);

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};

// ========================================
// RESET PASSWORD
// ========================================

export const resetPassword = async (req, res, next) => {
    try {
        const result = await resetUserPassword(req.body);

        clearRefreshCookie(res);

        return res.status(200).json({
            success: true,
            ...result
        });
    } catch (error) {
        next(error);
    }
};


export const googleLogin = async (req, res, next) => {
    try {
        const result = await googleAuthentication(req.body.idToken);

        // Existing Google account
        if (!result.registrationRequired) {
            return res.status(200).json({
                success: true,
                registrationRequired: false,
                message: "Google login successful",
                data: {
                    accessToken: result.accessToken,
                    refreshToken: result.refreshToken,
                    tokenType: "Bearer",
                    expiresIn: 604800,
                    refreshExpiresIn: 604800,
                    user: result.user
                }
            });
        }

        // New Google account
        return res.status(200).json({
            success: true,
            registrationRequired: true,
            message: "Google verified. Complete your registration.",
            data: {
                registrationToken: result.registrationToken,
                expiresIn: result.expiresIn,
                user: result.user
            }
        });

    } catch (error) {
        next(error);
    }
};


export const completeGoogleSignup = async (req, res, next) => {
    try {
        const result = await completeGoogleRegistration(req.body);

        return res.status(201).json({
            success: true,
            registrationRequired: false,
            phoneVerificationRequired: true,
            message: result.message,
            data: result.user
        });

    } catch (error) {
        next(error);
    }
};

