import mongoose from "mongoose";
import RecruiterInquiry from "../models/recruiterInquiryModel.js";


// ========================================
//  GET RECRUITER CONTACT REQUESTS
// GET /api/bouncer/inquiries
// ========================================

export const getInquiries = async (req, res, next) => {

    try {

        const userId = req.user._id;
        const { status } = req.query;

        const filter = { bouncerId: userId };

        if (status && status.toUpperCase() !== "ALL") {
            filter.status = status.toUpperCase();
        }

        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
        const [inquiries, total] = await Promise.all([
            RecruiterInquiry.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
            RecruiterInquiry.countDocuments(filter)
        ]);

        return res.status(200).json({

            success: true,

            message: "Recruiter inquiries fetched successfully",

            data: inquiries,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// RESPOND TO RECRUITER INQUIRY
// PATCH /api/bouncer/inquiries/:inquiryId/respond
// ========================================

export const respondToInquiry = async (req, res, next) => {

    try {

        const userId = req.user._id;
        const { inquiryId } = req.params;
        const { action, replyMessage } = req.body;

        if (!mongoose.Types.ObjectId.isValid(inquiryId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid inquiry ID"
            });
        }

        const inquiry = await RecruiterInquiry.findOne({
            _id: inquiryId,
            bouncerId: userId
        });

        if (!inquiry) {
            return res.status(404).json({
                success: false,
                message: "Recruiter inquiry not found"
            });
        }

        if (action === "ACCEPT") {
            inquiry.status = "ACCEPTED";
        } else if (action === "DECLINE") {
            inquiry.status = "DECLINED";
        }

        if (replyMessage !== undefined) {
            inquiry.bouncerReply = replyMessage;
        }

        inquiry.respondedAt = new Date();

        await inquiry.save();


        return res.status(200).json({

            success: true,

            message: "Inquiry response saved successfully",

            data: inquiry

        });

    } catch (error) {

        next(error);

    }

};