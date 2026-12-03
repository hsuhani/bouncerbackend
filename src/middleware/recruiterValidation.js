import { z } from "zod";

// Create Job Validation
export const createJobSchema = z.object({
    title: z.string().trim().min(3).max(120),

    positions: z.coerce.number().int().min(1),

    city: z.string().trim().min(2),

    venue: z.string().trim().min(2),

    jobDate: z.string().datetime(),

    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),

    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),

    paymentAmount: z.coerce.number().positive(),

    paymentType: z.enum([
        "PER_SHIFT",
        "PER_DAY",
        "PER_HOUR"
    ]),

    experienceRequired: z.coerce.number().min(0).default(0),

    description: z.string().max(3000).optional(),

    responsibilities: z.array(z.string().trim().min(1)).optional()
});

// Update Job Validation
export const updateJobSchema = createJobSchema
    .partial()
    .refine(data => Object.keys(data).length > 0, {
        message: "At least one field is required"
    });
export const updateApplicantStatusSchema = z.object({
    status: z.enum(["REVIEWED", "SHORTLISTED", "HIRED", "REJECTED"])
});
export const contactBouncerSchema = z.object({
    contactMethod: z.enum(["CALL", "WHATSAPP", "EMAIL"])
});