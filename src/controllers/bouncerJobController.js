import mongoose from "mongoose";
import Job from "../models/jobModel.js";
import JobApplication from "../models/jobApplicationModel.js";
import SavedJob from "../models/savedJobModel.js";


// ========================================
// LIST & FILTER ACTIVE JOBS
// GET /api/bouncer/jobs
// ========================================

export const getJobs = async (req, res, next) => {

    try {

        const userId = req.user._id;

        const {
            city,
            jobType,
            search,
            page = 1,
            limit = 10
        } = req.query;

        const filter = { status: "ACTIVE" };

        const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        if (city && city !== "ALL") {
            filter.city = new RegExp(`^${escapeRegex(city.trim())}$`, "i");
        }

        if (jobType && jobType !== "ALL") {
            filter.jobType = jobType.trim().toUpperCase();
        }

        if (search && search.trim()) {
            const regex = new RegExp(escapeRegex(search.trim().slice(0, 100)), "i");
            filter.$or = [
                { title: regex },
                { companyName: regex },
                { city: regex },
                { skillsRequired: regex }
            ];
        }

        const pageNumber = Math.max(1, Number(page) || 1);
        const pageSize = Math.min(50, Math.max(1, Number(limit) || 10));
        const skip = (pageNumber - 1) * pageSize;

        const [jobs, totalJobs, myApplications, mySavedJobs] = await Promise.all([
            Job.find(filter)
                .sort({ eventDate: 1, createdAt: -1 })
                .skip(skip)
                .limit(pageSize),
            Job.countDocuments(filter),
            JobApplication.find({ bouncerId: userId }).select("jobId status"),
            SavedJob.find({ bouncerId: userId }).select("jobId")
        ]);

        const appliedMap = new Map(
            myApplications.map(app => [app.jobId.toString(), app.status])
        );

        const savedSet = new Set(
            mySavedJobs.map(saved => saved.jobId.toString())
        );

        const formattedJobs = jobs.map(job => ({
            ...job.toObject(),
            isApplied: appliedMap.has(job._id.toString()),
            applicationStatus: appliedMap.get(job._id.toString()) || null,
            isSaved: savedSet.has(job._id.toString())
        }));


        return res.status(200).json({

            success: true,

            message: "Jobs fetched successfully",

            data: {
                jobs: formattedJobs,
                pagination: {
                    total: totalJobs,
                    page: pageNumber,
                    limit: pageSize,
                    totalPages: Math.ceil(totalJobs / pageSize)
                }
            }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// GET SINGLE JOB DETAILS
// GET /api/bouncer/jobs/:jobId
// ========================================

export const getJobDetails = async (req, res, next) => {

    try {

        const userId = req.user._id;
        const { jobId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findOne({ _id: jobId, status: "ACTIVE" });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        const [application, saved] = await Promise.all([
            JobApplication.findOne({ jobId, bouncerId: userId }),
            SavedJob.findOne({ jobId, bouncerId: userId })
        ]);


        return res.status(200).json({

            success: true,

            message: "Job details fetched successfully",

            data: {
                ...job.toObject(),
                isApplied: Boolean(application),
                applicationStatus: application?.status || null,
                pipelineStage: application?.pipelineStage || null,
                isSaved: Boolean(saved)
            }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// APPLY TO A JOB
// POST /api/bouncer/jobs/:jobId/apply
// ========================================

export const applyToJob = async (req, res, next) => {

    try {

        const userId = req.user._id;
        const { jobId } = req.params;
        const { coverNote } = req.body;

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findById(jobId);

        if (!job || job.status !== "ACTIVE") {
            return res.status(404).json({
                success: false,
                message: "Active job not found"
            });
        }

        const existingApplication = await JobApplication.findOne({
            jobId,
            bouncerId: userId
        });

        if (existingApplication) {
            return res.status(409).json({
                success: false,
                message: "You have already applied to this job"
            });
        }

        const application = await JobApplication.create({
            jobId,
            bouncerId: userId,
            coverNote: coverNote || ""
        });
        const response=await application.save();
        return res.status(201).json({

            success: true,

            message: "Applicastion submitted successfully",

            data: application

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// TOGGLE SAVE / UNSAVE JOB
// POST /api/bouncer/jobs/:jobId/save
// ========================================

export const toggleSaveJob = async (req, res, next) => {

    try {

        const userId = req.user._id;
        const { jobId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid job ID"
            });
        }

        const job = await Job.findOne({ _id: jobId, status: "ACTIVE" });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Job not found"
            });
        }

        const existingSaved = await SavedJob.findOne({
            jobId,
            bouncerId: userId
        });

        if (existingSaved) {
            await existingSaved.deleteOne();

            return res.status(200).json({
                success: true,
                message: "Job removed from saved list",
                data: { isSaved: false }
            });
        }

        await SavedJob.create({
            jobId,
            bouncerId: userId
        });


        return res.status(201).json({

            success: true,

            message: "Job saved successfully",

            data: { isSaved: true }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// GET SAVED JOBS
// GET /api/bouncer/jobs/saved
// ========================================

export const getSavedJobs = async (req, res, next) => {

    try {

        const userId = req.user._id;

        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
        const filter = { bouncerId: userId };
        const [savedJobs, total] = await Promise.all([
            SavedJob.find(filter).populate("jobId").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
            SavedJob.countDocuments(filter)
        ]);

        return res.status(200).json({

            success: true,

            message: "Saved jobs fetched successfully",

            data: savedJobs.filter(item => item.jobId !== null),
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// GET MY APPLICATIONS
// GET /api/bouncer/applications
// ========================================

export const getMyApplications = async (req, res, next) => {

    try {

        const userId = req.user._id;
        const { status } = req.query;

        const filter = { bouncerId: userId };
        if (status && status.toUpperCase() !== "ALL") {
            const allowed = ["PENDING", "ACCEPTED", "REJECTED", "HIRED"];
            if (!allowed.includes(status.toUpperCase())) {
                return res.status(400).json({ success: false, message: "Invalid application status" });
            }
            filter.status = status.toUpperCase();
        }
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
        const [applications, total] = await Promise.all([
            JobApplication.find(filter)
                .populate("jobId", "title companyName isCompanyVerified city eventDate payPerShift status")
                .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
            JobApplication.countDocuments(filter)
        ]);

        return res.status(200).json({

            success: true,

            message: "Applications fetched successfully",

            data: applications,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// WITHDRAW APPLICATION
// DELETE /api/bouncer/applications/:applicationId
// ========================================

export const withdrawApplication = async (req, res, next) => {

    try {

        const userId = req.user._id;
        const { applicationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(applicationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid application ID"
            });
        }

        const application = await JobApplication.findOne({
            _id: applicationId,
            bouncerId: userId
        });

        if (!application) {
            return res.status(404).json({
                success: false,
                message: "Application not found"
            });
        }

        if (application.status === "HIRED") {
            return res.status(400).json({
                success: false,
                message: "Cannot withdraw a hired application"
            });
        }

        await application.deleteOne();


        return res.status(200).json({

            success: true,

            message: "Application withdrawn successfully"

        });

    } catch (error) {

        next(error);

    }

};