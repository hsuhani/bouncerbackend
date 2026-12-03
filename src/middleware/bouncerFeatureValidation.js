import { z } from "zod";


// ========================================
// REPORT REVIEW VALIDATION
// ========================================

export const reportReviewSchema = z.object({
    reason: z
        .string()
        .trim()
        .min(5, "Report reason must be at least 5 characters")
        .max(500, "Report reason cannot exceed 500 characters")
});

// ========================================
// RESPOND TO RECRUITER INQUIRY VALIDATION
// ========================================

export const respondInquirySchema = z.object({
    action: z.enum(["ACCEPT", "DECLINE", "RESPOND"], {
        message: "Action must be ACCEPT, DECLINE, or RESPOND"
    }),

    replyMessage: z
        .string()
        .trim()
        .max(1000, "Reply message cannot exceed 1000 characters")
        .optional()
});

// ========================================
// APPLY TO JOB VALIDATION
// ========================================

export const applyJobSchema = z.object({
    coverNote: z
        .string()
        .trim()
        .max(1000, "Cover note cannot exceed 1000 characters")
        .optional()
});

