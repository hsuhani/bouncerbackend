import mongoose from "mongoose";
import Review from "../models/reviewModel.js";

// ========================================
//  GET MY RATINGS & REVIEWS
// GET /api/bouncer/reviews
// ========================================

export const getMyReviews = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const [reviews, totalReviews, stats] = await Promise.all([
      Review.find({ bouncerId: userId }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Review.countDocuments({ bouncerId: userId }),
      Review.aggregate([
        { $match: { bouncerId: userId } },
        { $group: { _id: null, averageRating: { $avg: "$rating" } } }
      ])
    ]);
    return res.status(200).json({
      success: true,
      message: "Reviews fetched successfully",
      data: {
        averageRating: Number((stats[0]?.averageRating || 0).toFixed(1)),
        totalReviews,
        reviews,
        pagination: { total: totalReviews, page, limit, totalPages: Math.ceil(totalReviews / limit) }
      }
    });
  } catch (error) {
    next(error);
  }
};

// ========================================
// REPORT INAPPROPRIATE REVIEW
// POST /api/bouncer/reviews/:reviewId/report
// ========================================

export const reportReview = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { reviewId } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reviewId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review ID",
      });
    }

    const review = await Review.findOne({
      _id: reviewId,
      bouncerId: userId,
    });

    if (!review) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    if (review.isReported) {
      return res.status(409).json({
        success: false,
        message: "This review has already been reported",
      });
    }

    review.isReported = true;
    review.reportReason = reason;
    review.reportedAt = new Date();

    await review.save();

    return res.status(200).json({
      success: true,

      message: "Review reported for moderation",

      data: review,
    });
  } catch (error) {
    next(error);
  }
};
