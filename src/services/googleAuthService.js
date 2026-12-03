
import crypto from "crypto";

import User from "../models/userModel.js";
import RefreshSession from "../models/refreshSessionModel.js";
import SocialAuthSession from "../models/socialAuthSessionModel.js";
import RecruiterProfile from "../models/recruiterProfileModel.js";

import {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken
} from "../utils/tokenUtils.js";

import { verifyGoogleToken } from "../utils/googleAuth.js";
import { isValidBouncerAge } from "../utils/ageValidator.js";


// ========================================
// CONSTANTS
// ========================================

const REFRESH_TOKEN_DAYS = 7;
const GOOGLE_REGISTRATION_MINUTES = 10;

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};


// ========================================
// CREATE LOGIN SESSION
// ========================================

const createLoginSession = async (user) => {

    const refreshToken = generateRefreshToken();

    const session = await RefreshSession.create({
        user: user._id,
        currentTokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(
            Date.now() +
            REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000
        )
    });

    const accessToken = generateAccessToken(
        user,
        session._id
    );

    return {
        accessToken,
        refreshToken,

        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            isPhoneVerified: user.isPhoneVerified
        }
    };
};


// ========================================
// GOOGLE LOGIN / REGISTRATION START
// ========================================

export const googleAuthentication = async (idToken) => {

    if (!idToken) {
        throw createError("Google ID token is required", 400);
    }

    // Verify token with Google
    const googleUser = await verifyGoogleToken(idToken);

    if (
        !googleUser?.googleId ||
        !googleUser?.email
    ) {
        throw createError("Invalid Google account information", 401);
    }

    const normalizedEmail = googleUser.email.trim().toLowerCase();

    // Find existing Google-linked account
    const existingUser = await User.findOne({
        googleId: googleUser.googleId
    });

    if (existingUser) {

        if (!existingUser.isActive) {
            throw createError("Your account is inactive", 403);
        }

        if (!existingUser.isPhoneVerified) {
            throw createError(
                "Please verify your phone number first",
                403
            );
        }

        const result = await createLoginSession(existingUser);

        return {
            registrationRequired: false,
            ...result
        };
    }

    // Do not automatically link accounts by email
    const emailExists = await User.findOne({
        email: normalizedEmail
    });

    if (emailExists) {
        throw createError(
            "An account with this email already exists. Please log in using your existing method.",
            409
        );
    }

    // Generate temporary registration token
    const registrationToken = crypto
        .randomBytes(48)
        .toString("hex");

    // Store only its hash
    const tokenHash = crypto
        .createHash("sha256")
        .update(registrationToken)
        .digest("hex");

    await SocialAuthSession.create({
        provider: "GOOGLE",
        providerId: googleUser.googleId,
        email: normalizedEmail,
        fullName: googleUser.fullName,
        tokenHash,
        expiresAt: new Date(
            Date.now() +
            GOOGLE_REGISTRATION_MINUTES * 60 * 1000
        )
    });

    return {
        registrationRequired: true,
        registrationToken,
        expiresIn: GOOGLE_REGISTRATION_MINUTES * 60,

        user: {
            fullName: googleUser.fullName,
            email: normalizedEmail
        }
    };
};


// ========================================
// COMPLETE GOOGLE REGISTRATION
// ========================================

export const completeGoogleRegistration = async (data) => {

    if (!data.registrationToken) {
        throw createError("Registration token is required", 400);
    }

    if (!["BOUNCER", "RECRUITER"].includes(data.role)) {
        throw createError("Invalid account role", 400);
    }

    if (!data.phone) {
        throw createError("Phone number is required", 400);
    }

    // Hash temporary registration token
    const tokenHash = crypto
        .createHash("sha256")
        .update(data.registrationToken)
        .digest("hex");

    // Find valid registration session
    const socialSession = await SocialAuthSession.findOne({
        provider: "GOOGLE",
        tokenHash,
        expiresAt: { $gt: new Date() }
    });

    if (!socialSession) {
        throw createError(
            "Registration session is invalid or expired. Please try Google login again.",
            401
        );
    }

    // Bouncer age validation
    if (data.role === "BOUNCER") {

        if (!data.dateOfBirth) {
            throw createError("Date of birth is required", 400);
        }

        if (!isValidBouncerAge(data.dateOfBirth)) {
            throw createError(
                "Bouncers must be between 20 and 40 years old",
                400
            );
        }
    }

    // Recruiter required fields
    if (data.role === "RECRUITER") {

        const requiredFields = [
            "companyName",
            "companyType",
            "companyAddress"
        ];

        for (const field of requiredFields) {
            if (!data[field]?.trim()) {
                throw createError(
                    `${field} is required for recruiter registration`,
                    400
                );
            }
        }
    }

    // Prevent duplicate email and phone
    const existingUser = await User.findOne({
        $or: [
            { email: socialSession.email },
            { phone: data.phone },
            { googleId: socialSession.providerId }
        ]
    });

    if (existingUser) {
        throw createError(
            "Email, phone number or Google account is already registered.",
            409
        );
    }

    // Atomically consume registration token
    const consumedSession = await SocialAuthSession.findOneAndDelete({
        _id: socialSession._id,
        tokenHash,
        expiresAt: { $gt: new Date() }
    });

    if (!consumedSession) {
        throw createError(
            "Registration session has already been used or expired.",
            401
        );
    }

    let user;

    try {

        // Create Google user
        user = await User.create({
            fullName: data.fullName?.trim() || socialSession.fullName,
            email: socialSession.email,
            phone: data.phone,
            ...(data.role === "BOUNCER" && {
                dateOfBirth: new Date(
                    `${data.dateOfBirth}T00:00:00.000Z`
                )
            }),
            role: data.role,
            googleId: socialSession.providerId,
            authProvider: "GOOGLE",
            isPhoneVerified: false,
            isActive: true
        });

        // Create recruiter profile
        if (data.role === "RECRUITER") {

            await RecruiterProfile.create({
                user: user._id,
                companyName: data.companyName.trim(),
                companyType: data.companyType,
                companyAddress: data.companyAddress.trim(),
                city: data.city || "",
                state: data.state || "",
                country: data.country || "India",
                pincode: data.pincode || "",
                gstin: data.gstin,
                verificationStatus: "PENDING"
            });
        }

    } catch (error) {

        // Roll back incomplete user creation
        if (user?._id) {
            await User.deleteOne({
                _id: user._id
            });
        }

        if (error.code === 11000) {
            throw createError(
                "Email, phone number or Google account is already registered.",
                409
            );
        }

        throw error;
    }

    return {
        message: "Registration completed. Please verify your phone number.",

        phoneVerificationRequired: true,

        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            isPhoneVerified: user.isPhoneVerified
        }
    };
};
