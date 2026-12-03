import axios from "axios";
import OtpSession from "../models/otpSessionModel.js";
import User from "../models/userModel.js";
import logger from "../utils/logger.js";

const getProviderUrl = () => {
    if (!process.env.TWO_FACTOR_API_KEY) {
        const error = new Error("SMS service is not configured");
        error.statusCode = 503;
        throw error;
    }
    return `https://2factor.in/API/V1/${process.env.TWO_FACTOR_API_KEY}`;
};

const providerError = () => Object.assign(new Error("OTP service is temporarily unavailable. Please try again."), { statusCode: 502 });

export const sendRegistrationOTP = async phone => {
    const user = await User.findOne({ phone, isActive: true });
    if (!user) throw Object.assign(new Error("Account not found. Register first."), { statusCode: 404 });
    if (user.isPhoneVerified) throw Object.assign(new Error("Phone number is already verified."), { statusCode: 400 });

    const existing = await OtpSession.findOne({ phone });
    if (existing && Date.now() - existing.lastSentAt.getTime() < 60_000) {
        throw Object.assign(new Error("Please wait 60 seconds before requesting another OTP."), { statusCode: 429 });
    }

    try {
        const response = await axios.get(`${getProviderUrl()}/SMS/${phone}/AUTOGEN`, { timeout: 12000 });
        if (response.data?.Status !== "Success" || !response.data?.Details) throw providerError();

        await OtpSession.findOneAndUpdate(
            { phone },
            {
                $set: {
                    sessionId: response.data.Details,
                    attempts: 0,
                    lastSentAt: new Date(),
                    expiresAt: new Date(Date.now() + 10 * 60_000)
                },
                $setOnInsert: { phone }
            },
            { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
        );
        return { message: "OTP sent successfully", expiresIn: 600 };
    } catch (error) {
        if (error.statusCode) throw error;
        logger.error("Registration OTP delivery failed", { message: error.message });
        throw providerError();
    }
};

export const verifyRegistrationOTP = async (phone, otp) => {
    const now = new Date();
    const session = await OtpSession.findOneAndUpdate(
        { phone, expiresAt: { $gt: now }, attempts: { $lt: 5 } },
        { $inc: { attempts: 1 } },
        { new: true }
    ).select("+sessionId");

    if (!session) {
        await OtpSession.deleteOne({ phone, attempts: { $gte: 5 } });
        throw Object.assign(new Error("OTP expired, invalid or attempt limit reached. Request a new OTP."), { statusCode: 400 });
    }

    try {
        const response = await axios.get(
            `${getProviderUrl()}/SMS/VERIFY/${encodeURIComponent(session.sessionId)}/${encodeURIComponent(otp)}`,
            { timeout: 12000 }
        );
        if (response.data?.Status !== "Success") {
            throw Object.assign(new Error("Invalid OTP"), { statusCode: 400 });
        }

        // Consume the OTP session before activating the account.
        const consumed = await OtpSession.deleteOne({ _id: session._id });
        if (!consumed.deletedCount) throw Object.assign(new Error("OTP has already been used"), { statusCode: 409 });

        const user = await User.findOneAndUpdate(
            { phone, isPhoneVerified: false, isActive: true },
            { $set: { isPhoneVerified: true } },
            { new: true }
        );
        if (!user) throw Object.assign(new Error("Account not found or already verified"), { statusCode: 404 });

        logger.info("Phone verification completed", { userId: user._id });
        return { message: "Phone number verified successfully" };
    } catch (error) {
        if (error.statusCode) throw error;
        logger.error("OTP provider verification failed", { message: error.message });
        throw providerError();
    }
};
