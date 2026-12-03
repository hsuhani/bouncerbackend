import User from "../models/userModel.js";
import RefreshSession from "../models/refreshSessionModel.js";
import { isValidBouncerAge } from "../utils/ageValidator.js";

import {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken
} from "../utils/tokenUtils.js";
import RecruiterProfile from "../models/recruiterProfileModel.js";


export const registerBouncer = async (userData) => {
    const { fullName, email, phone, password, dateOfBirth } = userData;

    // Check Bouncer age (20–40)
    if (!isValidBouncerAge(dateOfBirth)) {
        const error = new Error("Bouncers must be between 20 and 40 years old");
        error.statusCode = 400;
        throw error;
    }

    // Check existing email or phone
    const existingUser = await User.findOne({
        $or: [{ email }, { phone }]
    });

    if (existingUser) {
        const error = new Error("Email or phone number already registered");
        error.statusCode = 409;
        throw error;
    }

    // Create Bouncer account
    const user = await User.create({
        fullName,
        email,
        phone,
        password,
        dateOfBirth,
        role: "BOUNCER",
        isPhoneVerified: false
    });

    return {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isPhoneVerified: user.isPhoneVerified
    };
};

import jwt from "jsonwebtoken";
export const updateRecruiterCompanyProfile = async (userId, data) => {

    const profile = await RecruiterProfile.findOneAndUpdate(
        { user: userId },
        {
            $set: {
                gstin: data.gstin,
                ...(data.companyWorkEmail !== undefined && {
                    companyWorkEmail: data.companyWorkEmail
                })
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (!profile) {
        const error = new Error("Recruiter company profile not found");
        error.statusCode = 404;
        throw error;
    }

    return profile;
};

export const registerRecruiter = async (userData) => {

    const { fullName, email, phone, password } = userData;

    const existingUser = await User.findOne({
        $or: [
            { email },
            { phone }
        ]
    });

    if (existingUser) {
        const error = new Error("Email or phone already registered");
        error.statusCode = 409;
        throw error;
    }

    const user = await User.create({
        fullName,
        email,
        phone,
        password,
        role: "RECRUITER",
        isPhoneVerified: false
    });

    try {
        await RecruiterProfile.create({
            user: user._id,
            companyName: userData.companyName,
            companyType: userData.companyType,
            city: userData.city,
            state: userData.state,
            country: userData.country,
            pincode: userData.pincode,
            companyAddress: userData.companyAddress,
            gstin: userData.gstin,
            verificationStatus: "PENDING"
        });
    } catch (error) {
        await User.deleteOne({ _id: user._id });
        throw error;
    }

    return {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isPhoneVerified: user.isPhoneVerified
    };
};
export const loginUser = async ({ identifier, password, role }) => {
    // Find account using email or phone
    const user = await User.findOne({
        $and: [
            { role },
            {
                $or: [
                    { email: identifier.toLowerCase() },
                    { phone: identifier }
                ]
            }
        ]
    }).select("+password");

    if (!user) {
        const error = new Error("Invalid credentials");
        error.statusCode = 401;
        throw error;
    }

    if (!user.isPhoneVerified) {
        const error = new Error("Please verify your phone number first");
        error.statusCode = 403;
        throw error;
    }

    if (!user.isActive) {
        const error = new Error("Your account is inactive");
        error.statusCode = 403;
        throw error;
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
        const error = new Error("Invalid credentials");
        error.statusCode = 401;
        throw error;
    }

    // Generate refresh token
    const refreshToken = generateRefreshToken();

    // Store only token hash
    const refreshTokenHash = hashRefreshToken(refreshToken);

    const session = await RefreshSession.create({
        user: user._id,
        currentTokenHash: refreshTokenHash,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    });

    // Generate access token
    const accessToken = generateAccessToken(user, session._id);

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




export const logoutUser = async (userId, sessionId) => {
    const session = await RefreshSession.findOneAndUpdate(
        {
            _id: sessionId,
            user: userId,
            revokedAt: null
        },
        {
            $set: {
                revokedAt: new Date()
            }
        },
        { new: true }
    );

    if (!session) {
        const error = new Error("Session already logged out or not found");
        error.statusCode = 401;
        throw error;
    }

    return true;
};
export const getRecruiterCompanyProfile = async (userId) => {
    const profile = await RecruiterProfile.findOne({ user: userId });

    if (!profile) {
        const error = new Error("Recruiter profile not found");
        error.statusCode = 404;
        throw error;
    }

    return profile;
};
export const refreshUserTokens = async (refreshToken) => {
    if (!refreshToken) {
        const error = new Error("Refresh token required. Please log in again.");
        error.statusCode = 401;
        throw error;
    }

    const oldTokenHash = hashRefreshToken(refreshToken);
    const newRefreshToken = generateRefreshToken();
    const newTokenHash = hashRefreshToken(newRefreshToken);

    const now = new Date();
    const newExpiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Atomically rotate the token so it cannot be used twice
    const session = await RefreshSession.findOneAndUpdate(
        {
            currentTokenHash: oldTokenHash,
            revokedAt: null,
            expiresAt: { $gt: now }
        },
        {
            $set: {
                currentTokenHash: newTokenHash,
                expiresAt: newExpiry
            },
            $push: {
                usedTokenHashes: {
                    $each: [oldTokenHash],
                    $slice: -30
                }
            }
        },
        { new: true }
    ).select("user");

    if (!session) {
        // Check whether this token was already used
        const reusedSession = await RefreshSession.findOne({
            usedTokenHashes: oldTokenHash
        }).select("_id");

        if (reusedSession) {
            // Reuse detected: revoke the entire login session
            await RefreshSession.updateOne(
                { _id: reusedSession._id, revokedAt: null },
                { $set: { revokedAt: new Date() } }
            );

            const error = new Error(
                "Refresh token reuse detected. Please log in again."
            );
            error.statusCode = 401;
            throw error;
        }

        const error = new Error(
            "Invalid or expired refresh token. Please log in again."
        );
        error.statusCode = 401;
        throw error;
    }

    const user = await User.findById(session.user).select(
        "_id role isActive isPhoneVerified"
    );

    if (!user || !user.isActive || !user.isPhoneVerified) {
        await RefreshSession.updateOne(
            { _id: session._id },
            { $set: { revokedAt: new Date() } }
        );

        const error = new Error("Account is inactive or unavailable");
        error.statusCode = 401;
        throw error;
    }

    const accessToken = generateAccessToken(user, session._id);

    return {
        accessToken,
        refreshToken: newRefreshToken
    };
};
