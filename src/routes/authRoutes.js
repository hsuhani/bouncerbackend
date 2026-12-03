
import express from "express";
import rateLimit from "express-rate-limit";

import {
    register,
    recruiterRegister,
    sendOTP,
    verifyOTP,
    login,
    logout,
    forgotPassword,
    resetPassword,
    refreshToken,
    updateCompanyProfile,
    getCompanyProfile
} from "../controllers/authController.js";
import {
    googleLogin,
    completeGoogleSignup
} from "../controllers/authController.js";
import {
    registerSchema,
    recruiterRegisterSchema,
    sendOTPSchema,
    verifyOTPSchema,
    validateRequest,
    loginSchema,
    forgotPasswordSchema,
    googleLoginSchema,
completeGoogleRegistrationSchema,
    resetPasswordSchema,
    companyProfileSchema,refreshTokenSchema
} from "../middleware/validateRequest.js";

import authMiddleware from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";

const router = express.Router();

// Registration: 5 attempts per 15 minutes
const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many registration attempts. Try again later."
    }
});

// Login: 10 attempts per 15 minutes
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many login attempts. Try again later."
    }
});

// OTP verification: 5 attempts per 15 minutes
const otpVerifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many OTP verification attempts. Try again later."
    }
});

// Sending OTP: 5 requests per hour
const otpLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many OTP requests. Try again later."
    }
});

// Password reset: 5 attempts per 15 minutes
const passwordResetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many password reset attempts. Try again later."
    }
});

// REGISTRATION
router.post(
    "/register",
    registerLimiter,
    validateRequest(registerSchema),
    register
);

router.post(
    "/recruiter/register",
    registerLimiter,
    validateRequest(recruiterRegisterSchema),
    recruiterRegister
);

// RECRUITER COMPANY PROFILE
router.get(
    "/recruiter/company-profile",
    authMiddleware,
    allowRoles("RECRUITER"),
    getCompanyProfile
);

router.patch(
    "/recruiter/company-profile",
    authMiddleware,
    allowRoles("RECRUITER"),
    validateRequest(companyProfileSchema),
    updateCompanyProfile
);

// OTP
router.post(
    "/send-otp",
    otpLimiter,
    validateRequest(sendOTPSchema),
    sendOTP
);

router.post(
    "/verify-otp",
    otpVerifyLimiter,
    validateRequest(verifyOTPSchema),
    verifyOTP
);
// GOOGLE LOGIN / REGISTRATION
router.post(
    "/google",
    loginLimiter,
    validateRequest(googleLoginSchema),
    googleLogin
);

// COMPLETE GOOGLE REGISTRATION
router.post(
    "/google/complete-registration",
    registerLimiter,
    validateRequest(completeGoogleRegistrationSchema),
    completeGoogleSignup
);
// LOGIN
router.post(
    "/login",
    loginLimiter,
    validateRequest(loginSchema),
    login
);

// CURRENT USER
router.get("/me", authMiddleware, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authenticated user fetched successfully",
        data: {
            id: req.user._id,
            fullName: req.user.fullName,
            email: req.user.email,
            phone: req.user.phone,
            role: req.user.role
        }
    });
});

// ROLE PROTECTION
router.get(
    "/bouncer-only",
    authMiddleware,
    allowRoles("BOUNCER"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Welcome Bouncer!"
        });
    }
);

router.get(
    "/recruiter-only",
    authMiddleware,
    allowRoles("RECRUITER"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Welcome Recruiter!"
        });
    }
);

// LOGOUT
router.post("/logout", authMiddleware, logout);

// PASSWORD RESET
router.post(
    "/forgot-password",
    otpLimiter,
    validateRequest(forgotPasswordSchema),
    forgotPassword
);

router.post(
    "/reset-password",
    passwordResetLimiter,
    validateRequest(resetPasswordSchema),
    resetPassword
);

// REFRESH TOKEN
router.post("/refresh", refreshToken);
export default router;