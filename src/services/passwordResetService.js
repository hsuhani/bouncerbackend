import axios from "axios";
import User from "../models/userModel.js";
import PasswordReset from "../models/passwordResetModel.js";
import RefreshSession from "../models/refreshSessionModel.js";
import logger from "../utils/logger.js";

const getProviderUrl = () => {
    if (!process.env.TWO_FACTOR_API_KEY) {
        const error = new Error("SMS service is not configured");
        error.statusCode = 503;
        throw error;
    }
    return `https://2factor.in/API/V1/${process.env.TWO_FACTOR_API_KEY}`;
};
const providerError = () => Object.assign(new Error("Unable to process OTP right now. Please try again later."), { statusCode: 502 });
const genericResponse = { message: "If the account exists, a password reset OTP will be sent." };

export const sendPasswordResetOTP = async phone => {
    const user = await User.findOne({ phone, isPhoneVerified: true, isActive: true }).select("_id");
    if (!user) return genericResponse;

    const existing = await PasswordReset.findOne({ phone });
    if (existing && Date.now() - existing.lastSentAt.getTime() < 60_000) {
        // Keep the response identical so the endpoint does not disclose whether a phone is registered.
        return genericResponse;
    }

    try {
        const response = await axios.get(`${getProviderUrl()}/SMS/${phone}/AUTOGEN`, { timeout: 12000 });
        if (response.data?.Status !== "Success" || !response.data?.Details) throw providerError();

        await PasswordReset.findOneAndUpdate(
            { phone },
            {
                $set: {
                    sessionId: response.data.Details,
                    attempts: 0,
                    lastSentAt: new Date(),
                    expiresAt: new Date(Date.now() + 5 * 60_000)
                },
                $setOnInsert: { phone }
            },
            { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
        );
        return genericResponse;
    } catch (error) {
        if (error.statusCode) throw error;
        logger.error("Password reset OTP delivery failed", { message: error.message });
        throw providerError();
    }
};

export const resetUserPassword = async ({ phone, otp, newPassword }) => {
    const now = new Date();
    const resetSession = await PasswordReset.findOneAndUpdate(
        { phone, expiresAt: { $gt: now }, attempts: { $lt: 5 } },
        { $inc: { attempts: 1 } },
        { new: true }
    ).select("+sessionId");

    if (!resetSession) {
        await PasswordReset.deleteOne({ phone, attempts: { $gte: 5 } });
        throw Object.assign(new Error("OTP expired, invalid or attempt limit reached. Request a new OTP."), { statusCode: 400 });
    }

    let verification;
    try {
        verification = await axios.get(
            `${getProviderUrl()}/SMS/VERIFY/${encodeURIComponent(resetSession.sessionId)}/${encodeURIComponent(otp)}`,
            { timeout: 12000 }
        );
    } catch (error) {
        logger.error("Password reset OTP verification service failed", { message: error.message });
        throw providerError();
    }

    if (verification.data?.Status !== "Success") {
        throw Object.assign(new Error("Invalid OTP"), { statusCode: 400 });
    }

    // Atomically consume the reset session; only one concurrent request can win.
    const consumed = await PasswordReset.deleteOne({ _id: resetSession._id });
    if (!consumed.deletedCount) {
        throw Object.assign(new Error("OTP has already been used"), { statusCode: 409 });
    }

    const user = await User.findOne({ phone, isPhoneVerified: true, isActive: true }).select("+password");
    if (!user) throw Object.assign(new Error("Account is unavailable"), { statusCode: 404 });

    user.password = newPassword;
    await user.save();

    await RefreshSession.updateMany(
        { user: user._id, revokedAt: null },
        { $set: { revokedAt: new Date() } }
    );

    logger.info("Password reset completed", { userId: user._id });
    return { message: "Password reset successful. Please log in again." };
};
