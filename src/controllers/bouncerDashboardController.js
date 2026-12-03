import BouncerProfile from "../models/bouncerProfileModel.js";
import Certification from "../models/certificationModel.js";
import Availability from "../models/availabilityModel.js";
import Kyc from "../models/kycModel.js";
import RecruiterInquiry from "../models/recruiterInquiryModel.js";
import Job from "../models/jobModel.js";
import Review from "../models/reviewModel.js";
import Notification from "../models/notificationModel.js";

// ========================================
// HELPER: CALCULATE PROFILE COMPLETION %
// ========================================

const calculateProfileCompletion = (profile, certCount) => {

    let score = 0;

    if (profile?.professionalHeadline) score += 15;
    if (profile?.city && profile?.completeAddress) score += 15;
    if (profile?.professionalSummary) score += 15;
    if (profile?.profilePhoto?.url) score += 15;
    if (profile?.skills?.length > 0) score += 15;
    if (profile?.workExperience?.length > 0) score += 15;
    if (certCount > 0) score += 10;

    return score;
};


// ========================================
//  GET BOUNCER DASHBOARD SUMMARY
// GET /api/bouncer/dashboard
// ========================================

export const getBouncerDashboard = async (req, res, next) => {

    try {

        const userId = req.user._id;

        const [
            profile,
            certCount,
            availability,
            kycLegacy,
            pendingInquiries,
            pendingInquiriesCount,
            recommendedJobs,
            unreadNotificationsCount,
            reviewStats
        ] = await Promise.all([
            BouncerProfile.findOne({ userId }),
            Certification.countDocuments({ userId }),
            Availability.findOne({ userId }),
            Kyc.findOne({ userId }),
            RecruiterInquiry.find({
                bouncerId: userId,
                status: "PENDING"
            })
                .sort({ createdAt: -1 })
                .limit(5),
            RecruiterInquiry.countDocuments({ bouncerId: userId, status: "PENDING" }),
            Job.find({ status: "ACTIVE" })
                .sort({ createdAt: -1 })
                .limit(5),
            Notification.countDocuments({
                userId,
                isRead: false
            }),
            Review.aggregate([
                { $match: { bouncerId: userId } },
                { $group: { _id: null, reviewCount: { $sum: 1 }, averageRating: { $avg: "$rating" } } }
            ])
        ]);


        const reviewCount = reviewStats[0]?.reviewCount || 0;
        const averageRating = Number((reviewStats[0]?.averageRating || 0).toFixed(1));

        const kycStatus = kycLegacy ? "PENDING" : "NOT_STARTED";


        return res.status(200).json({

            success: true,

            message: "Bouncer dashboard fetched successfully",

            data: {

                bouncer: {
                    id: req.user._id,
                    fullName: req.user.fullName,
                    profilePhoto: profile?.profilePhoto?.url || null
                },

                availabilityStatus:
                    availability?.currentStatus || "AVAILABLE",

                kycStatus,

                profileCompletionPercentage:
                    calculateProfileCompletion(profile, certCount),

                stats: {
                    averageRating,
                    reviewCount,
                    unreadNotificationsCount
                },

                pendingInquiriesCount,

                pendingInquiries,

                recommendedJobs

            }

        });

    } catch (error) {

        next(error);

    }

};

// ========================================
// GET FEATURED VERIFIED BOUNCERS (PUBLIC)
// GET /api/bouncer/featured
// ========================================

export const getFeaturedBouncers = async (req, res, next) => {
    try {
        const profiles = await BouncerProfile.aggregate([
            {
                $lookup: {
                    from: "users",
                    let: { profileUserId: "$userId" },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$_id", "$$profileUserId"] },
                                role: "BOUNCER",
                                isActive: true,
                                isPhoneVerified: true
                            }
                        },
                        { $project: { fullName: 1 } }
                    ],
                    as: "user"
                }
            },
            { $unwind: "$user" },
            { $sort: { totalYearsExperience: -1, createdAt: -1 } },
            { $limit: 10 },
            {
                $project: {
                    userId: "$user",
                    professionalHeadline: 1,
                    totalYearsExperience: 1,
                    city: 1,
                    profilePhoto: 1,
                    skills: 1
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            message: "Featured bouncers fetched successfully",
            data: profiles
        });
    } catch (error) {
        next(error);
    }
};
