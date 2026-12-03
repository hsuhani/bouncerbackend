import mongoose from "mongoose";
import User from "../models/userModel.js";
import BouncerProfile from "../models/bouncerProfileModel.js";
import SavedCandidate from "../models/savedCandidateModel.js";
import Job from "../models/jobModel.js";
import JobApplication from "../models/jobApplicationModel.js";
import ContactedBouncer from "../models/contactedBouncerModel.js";
import RecentlyViewedBouncer from "../models/recentlyViewedBouncerModel.js";
import RecruiterProfile from "../models/recruiterProfileModel.js";

const httpError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });
const validId = (id, label = "ID") => {
    if (!mongoose.isValidObjectId(id)) throw httpError(`Invalid ${label}`, 400);
};

const pagination = (filters = {}) => {
    const page = Math.max(1, Number.parseInt(filters.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(filters.limit, 10) || 10));
    return { page, limit, skip: (page - 1) * limit };
};

const escapeRegex = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const findBouncers = async (filters = {}) => {
    const { page, limit, skip } = pagination(filters);
    const profileMatch = {};
    if (filters.city?.trim()) profileMatch.city = { $regex: escapeRegex(filters.city.trim()), $options: "i" };
    if (filters.minExperience !== undefined || filters.maxExperience !== undefined) {
        profileMatch.totalYearsExperience = {};
        if (filters.minExperience !== undefined) profileMatch.totalYearsExperience.$gte = Number(filters.minExperience);
        if (filters.maxExperience !== undefined) profileMatch.totalYearsExperience.$lte = Number(filters.maxExperience);
    }
    if (filters.skill?.trim()) profileMatch.skills = { $regex: escapeRegex(filters.skill.trim()), $options: "i" };

    const userMatch = {
        $expr: { $eq: ["$_id", "$$profileUserId"] },
        role: "BOUNCER",
        isActive: true,
        isPhoneVerified: true
    };
    if (filters.search?.trim()) userMatch.fullName = { $regex: escapeRegex(filters.search.trim().slice(0, 100)), $options: "i" };

    const result = await BouncerProfile.aggregate([
        { $match: profileMatch },
        {
            $lookup: {
                from: "users",
                let: { profileUserId: "$userId" },
                pipeline: [
                    { $match: userMatch },
                    { $project: { fullName: 1, phone: 1, email: 1 } }
                ],
                as: "userData"
            }
        },
        { $unwind: "$userData" },
        { $sort: { createdAt: -1 } },
        {
            $facet: {
                bouncers: [
                    { $skip: skip },
                    { $limit: limit },
                    { $set: { userId: "$userData" } },
                    { $unset: ["userData", "completeAddress", "pincode"] }
                ],
                metadata: [{ $count: "total" }]
            }
        }
    ]);
    const bouncers = result[0]?.bouncers || [];
    const total = result[0]?.metadata?.[0]?.total || 0;
    return { bouncers, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getBouncerDetails = async (recruiterId, bouncerId) => {
    validId(bouncerId, "bouncer ID");
    const bouncer = await User.findOne({ _id: bouncerId, role: "BOUNCER", isActive: true, isPhoneVerified: true })
        .select("fullName email phone");
    if (!bouncer) throw httpError("Bouncer not found", 404);
    const profile = await BouncerProfile.findOne({ userId: bouncerId })
        .select("-completeAddress -pincode").lean();
    if (!profile) throw httpError("Bouncer profile not found", 404);
    await RecentlyViewedBouncer.findOneAndUpdate(
        { recruiter: recruiterId, bouncer: bouncerId },
        { $setOnInsert: { recruiter: recruiterId, bouncer: bouncerId } },
        { upsert: true, new: true, runValidators: true }
    );
    return { ...profile, userId: bouncer };
};

export const createRecruiterJob = async (recruiterId, data) => {
    const profile = await RecruiterProfile.findOne({ user: recruiterId }).select("companyName verificationStatus");
    if (!profile) throw httpError("Complete your recruiter company profile before creating a job", 400);
    const job = await Job.create({
        recruiterId,
        companyName: profile.companyName,
        isCompanyVerified: profile.verificationStatus === "VERIFIED",
        title: data.title,
        positionsCount: data.positions,
        city: data.city,
        venueAddress: data.venue,
        eventDate: new Date(data.jobDate),
        startTime: data.startTime,
        endTime: data.endTime,
        payPerShift: data.paymentAmount,
        paymentType: data.paymentType,
        requiredExperienceYears: data.experienceRequired ?? 0,
        description: data.description ?? "",
        responsibilities: Array.isArray(data.responsibilities) ? data.responsibilities.join("\n") : (data.responsibilities ?? ""),
        status: "ACTIVE"
    });
    return job;
};

export const saveBouncer = async (recruiterId, bouncerId) => {
    validId(bouncerId, "bouncer ID");
    const exists = await User.exists({ _id: bouncerId, role: "BOUNCER", isActive: true, isPhoneVerified: true });
    if (!exists) throw httpError("Bouncer not found", 404);
    try { return await SavedCandidate.create({ recruiter: recruiterId, bouncer: bouncerId }); }
    catch (error) { if (error.code === 11000) throw httpError("Bouncer already saved", 409); throw error; }
};

export const removeSavedBouncer = async (recruiterId, bouncerId) => {
    validId(bouncerId, "bouncer ID");
    const result = await SavedCandidate.findOneAndDelete({ recruiter: recruiterId, bouncer: bouncerId });
    if (!result) throw httpError("Saved bouncer not found", 404);
    return result;
};

export const getSavedBouncers = async recruiterId => {
    const rows = await SavedCandidate.find({ recruiter: recruiterId })
        .populate({ path: "bouncer", match: { role: "BOUNCER", isActive: true }, select: "fullName phone email" })
        .sort({ createdAt: -1 }).lean();
    return rows.filter(row => row.bouncer);
};

export const getRecentlyViewedBouncers = async recruiterId => {
    const rows = await RecentlyViewedBouncer.find({ recruiter: recruiterId })
        .populate({ path: "bouncer", match: { role: "BOUNCER", isActive: true }, select: "fullName phone email" })
        .sort({ updatedAt: -1 }).limit(20).lean();
    return rows.filter(row => row.bouncer);
};

export const trackContactedBouncer = async (recruiterId, bouncerId, contactMethod) => {
    validId(bouncerId, "bouncer ID");
    const exists = await User.exists({ _id: bouncerId, role: "BOUNCER", isActive: true, isPhoneVerified: true });
    if (!exists) throw httpError("Bouncer not found", 404);
    return ContactedBouncer.findOneAndUpdate(
        { recruiter: recruiterId, bouncer: bouncerId },
        { $set: { contactMethod, contactedAt: new Date() }, $setOnInsert: { recruiter: recruiterId, bouncer: bouncerId } },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
};

export const getContactedBouncers = async recruiterId => {
    const rows = await ContactedBouncer.find({ recruiter: recruiterId })
        .populate({ path: "bouncer", match: { role: "BOUNCER", isActive: true }, select: "fullName phone email" })
        .sort({ contactedAt: -1 }).lean();
    return rows.filter(row => row.bouncer);
};

const jobStatusFilter = status => {
    if (!status) return undefined;
    const normalized = String(status).toUpperCase();
    if (normalized === "PUBLISHED" || normalized === "ACTIVE") return "ACTIVE";
    if (["DRAFT", "CLOSED"].includes(normalized)) return normalized;
    throw httpError("Invalid job status");
};

export const getRecruiterJobs = async (recruiterId, filters = {}) => {
    const { page, limit, skip } = pagination(filters);
    const query = { recruiterId };
    const status = jobStatusFilter(filters.status);
    if (status) query.status = status;
    const [jobs, total] = await Promise.all([
        Job.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Job.countDocuments(query)
    ]);
    return { jobs: jobs.map(job => ({ ...job, status: job.status === "ACTIVE" ? "PUBLISHED" : job.status })),
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
};

export const getRecruiterJobDetails = async (recruiterId, jobId) => {
    validId(jobId, "job ID");
    const job = await Job.findOne({ _id: jobId, recruiterId }).lean();
    if (!job) throw httpError("Job not found", 404);
    return { ...job, status: job.status === "ACTIVE" ? "PUBLISHED" : job.status };
};

export const updateRecruiterJob = async (recruiterId, jobId, data) => {
    validId(jobId, "job ID");
    const job = await Job.findOne({ _id: jobId, recruiterId });
    if (!job) throw httpError("Job not found", 404);
    if (job.status !== "DRAFT") throw httpError("Only draft jobs can be updated", 400);
    const map = {
        title: "title", positions: "positionsCount", city: "city", venue: "venueAddress",
        jobDate: "eventDate", startTime: "startTime", endTime: "endTime",
        paymentAmount: "payPerShift", paymentType: "paymentType",
        experienceRequired: "requiredExperienceYears", description: "description"
    };
    for (const [input, field] of Object.entries(map)) if (data[input] !== undefined) job[field] = input === "jobDate" ? new Date(data[input]) : data[input];
    if (data.responsibilities !== undefined) job.responsibilities = Array.isArray(data.responsibilities) ? data.responsibilities.join("\n") : data.responsibilities;
    await job.save();
    return job;
};

export const publishRecruiterJob = async (recruiterId, jobId) => {
    validId(jobId, "job ID");
    const job = await Job.findOne({ _id: jobId, recruiterId });
    if (!job) throw httpError("Job not found", 404);
    if (job.status !== "DRAFT") throw httpError("Only draft jobs can be published", 400);
    job.status = "ACTIVE";
    await job.save();
    return { ...job.toObject(), status: "PUBLISHED" };
};

export const closeRecruiterJob = async (recruiterId, jobId) => {
    validId(jobId, "job ID");
    const job = await Job.findOne({ _id: jobId, recruiterId });
    if (!job) throw httpError("Job not found", 404);
    if (job.status !== "ACTIVE") throw httpError("Only published jobs can be closed", 400);
    job.status = "CLOSED";
    await job.save();
    return job;
};

export const deleteRecruiterDraftJob = async (recruiterId, jobId) => {
    validId(jobId, "job ID");
    const job = await Job.findOneAndDelete({ _id: jobId, recruiterId, status: "DRAFT" });
    if (!job) throw httpError("Draft job not found", 404);
    return job;
};

const pipelineStatus = status => {
    if (!status) return undefined;
    const value = String(status).toUpperCase();
    if (!["NEW", "REVIEWED", "SHORTLISTED", "HIRED", "REJECTED"].includes(value)) throw httpError("Invalid applicant status");
    return value;
};

export const getJobApplicants = async (recruiterId, jobId, filters = {}) => {
    validId(jobId, "job ID");
    const job = await Job.findOne({ _id: jobId, recruiterId }).select("_id");
    if (!job) throw httpError("Job not found", 404);
    const { page, limit, skip } = pagination(filters);
    const query = { jobId, };
    const status = pipelineStatus(filters.status);
    if (status) query.pipelineStage = status;
    const [applications, total] = await Promise.all([
        JobApplication.find(query).populate({ path: "bouncerId", select: "fullName phone email" })
            .sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        JobApplication.countDocuments(query)
    ]);
    return {
        applications: applications.map(application => ({
            ...application,
            bouncer: application.bouncerId
        })),
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    };
};

export const updateApplicantStatus = async (recruiterId, applicationId, status) => {
    validId(applicationId, "application ID");
    const application = await JobApplication.findById(applicationId);
    if (!application) throw httpError("Application not found", 404);
    const ownsJob = await Job.exists({ _id: application.jobId, recruiterId });
    if (!ownsJob) throw httpError("Application not found", 404);
    const next = pipelineStatus(status);
    application.pipelineStage = next;
    if (next === "HIRED") application.status = "HIRED";
    else if (next === "REJECTED") application.status = "REJECTED";
    else if (application.status === "REJECTED" || application.status === "HIRED") application.status = "PENDING";
    await application.save();
    return application;
};

export const getRecruiterDashboardStats = async recruiterId => {
    const recruiterObjectId = new mongoose.Types.ObjectId(recruiterId);
    const [totalJobs, activeJobs, draftJobs, closedJobs, savedBouncers, applicantStats, contactedBouncers, recentlyViewedBouncers] = await Promise.all([
        Job.countDocuments({ recruiterId }),
        Job.countDocuments({ recruiterId, status: "ACTIVE" }),
        Job.countDocuments({ recruiterId, status: "DRAFT" }),
        Job.countDocuments({ recruiterId, status: "CLOSED" }),
        SavedCandidate.countDocuments({ recruiter: recruiterId }),
        JobApplication.aggregate([
            {
                $lookup: {
                    from: "jobs",
                    localField: "jobId",
                    foreignField: "_id",
                    as: "job"
                }
            },
            { $unwind: "$job" },
            { $match: { "job.recruiterId": recruiterObjectId } },
            { $count: "total" }
        ]),
        ContactedBouncer.countDocuments({ recruiter: recruiterId }),
        RecentlyViewedBouncer.countDocuments({ recruiter: recruiterId })
    ]);
    return {
        totalJobs,
        activeJobs,
        draftJobs,
        closedJobs,
        savedBouncers,
        totalApplicants: applicantStats[0]?.total || 0,
        contactedBouncers,
        recentlyViewedBouncers
    };
};
