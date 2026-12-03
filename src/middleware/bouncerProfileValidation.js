import { z } from "zod";


// BASIC PROFILE
export const updateProfileSchema = z.object({

    fullName: z.string()
        .trim()
        .min(2)
        .max(80)
        .optional(),

    professionalHeadline: z.string()
        .trim()
        .max(150)
        .optional(),

    totalYearsExperience: z.coerce.number()
        .min(0)
        .max(60)
        .optional(),

    city: z.string().trim().max(100).optional(),

    state: z.string().trim().max(100).optional(),

    country: z.string().trim().max(100).optional(),

    pincode: z.string()
        .regex(/^\d{6}$/)
        .optional(),

    completeAddress: z.string()
        .trim()
        .max(300)
        .optional(),

    professionalSummary: z.string()
        .trim()
        .max(2000)
        .optional()

}).strict().refine(
    data => Object.keys(data).length > 0,
    { message: "At least one field is required" }
);


// WORK EXPERIENCE
const experienceFields = {
    companyName: z.string().trim().max(120).optional(),

    venueName: z.string().trim().max(120).optional(),

    jobPosition: z.string()
        .trim()
        .min(2)
        .max(120),

    workLocation: z.string().trim().max(120).optional(),

    startDate: z.coerce.date(),

    endDate: z.coerce.date().nullable().optional(),

    currentlyWorkingHere: z.boolean().default(false),

    responsibilities: z.string().trim().max(1000).optional(),

    description: z.string().trim().max(2000).optional()
};


// ADD EXPERIENCE
export const addExperienceSchema = z.object(
    experienceFields
).strict().superRefine((data, ctx) => {

    if (data.currentlyWorkingHere && data.endDate) {
        ctx.addIssue({
            code: "custom",
            path: ["endDate"],
            message: "End date must be empty for current employment"
        });
    }

    if (!data.currentlyWorkingHere && !data.endDate) {
        ctx.addIssue({
            code: "custom",
            path: ["endDate"],
            message: "End date is required"
        });
    }

    if (data.endDate && data.endDate < data.startDate) {
        ctx.addIssue({
            code: "custom",
            path: ["endDate"],
            message: "End date cannot be before start date"
        });
    }
});


// UPDATE EXPERIENCE
export const updateExperienceSchema = z.object({
    companyName: z.string().trim().max(120).optional(),
    venueName: z.string().trim().max(120).optional(),
    jobPosition: z.string().trim().min(2).max(120).optional(),
    workLocation: z.string().trim().max(120).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().nullable().optional(),
    currentlyWorkingHere: z.boolean().optional(),
    responsibilities: z.string().trim().max(1000).optional(),
    description: z.string().trim().max(2000).optional()

}).strict().refine(
    data => Object.keys(data).length > 0,
    { message: "At least one field is required" }
);


// UPDATE SKILLS
export const updateSkillsSchema = z.object({
    skills: z.array(
        z.string().trim().min(1).max(60)
    ).max(30)
}).strict();