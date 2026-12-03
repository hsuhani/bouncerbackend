
import {
    findBouncers,
    getBouncerDetails,
    saveBouncer,
    removeSavedBouncer,
    getJobApplicants,
    getSavedBouncers,
    closeRecruiterJob,
    deleteRecruiterDraftJob,
    updateApplicantStatus,
    createRecruiterJob,
    publishRecruiterJob,
    getRecruiterJobs,
    getRecruiterJobDetails,
    updateRecruiterJob,
    getRecruiterDashboardStats,
    getRecentlyViewedBouncers,
    trackContactedBouncer,
    getContactedBouncers
} from "../services/recruiterService.js";

// Find Bouncers
export const getBouncers = async (req, res, next) => {
    try {
        const result = await findBouncers(req.query);

        return res.status(200).json({
            success: true,
            message: "Bouncers fetched successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// View Bouncer Profile and Track Recently Viewed
export const getBouncerProfile = async (req, res, next) => {
    try {
        const bouncer = await getBouncerDetails(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Bouncer profile fetched successfully",
            data: bouncer
        });
    } catch (error) {
        next(error);
    }
};

// Get Recently Viewed Bouncers
export const getRecentlyViewedBouncerList = async (req, res, next) => {
    try {
        const result = await getRecentlyViewedBouncers(req.user._id);

        return res.status(200).json({
            success: true,
            message: "Recently viewed Bouncers fetched successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Save Bouncer
export const saveBouncerProfile = async (req, res, next) => {
    try {
        const result = await saveBouncer(
            req.user._id,
            req.params.id
        );

        return res.status(201).json({
            success: true,
            message: "Bouncer saved successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Remove Saved Bouncer
export const deleteSavedBouncer = async (req, res, next) => {
    try {
        await removeSavedBouncer(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Bouncer removed from saved candidates"
        });
    } catch (error) {
        next(error);
    }
};

// Get Saved Bouncers
export const getSavedBouncerList = async (req, res, next) => {
    try {
        const result = await getSavedBouncers(req.user._id);

        return res.status(200).json({
            success: true,
            message: "Saved Bouncers fetched successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Track Contacted Bouncer
export const contactBouncer = async (req, res, next) => {
    try {
        const result = await trackContactedBouncer(
            req.user._id,
            req.params.id,
            req.body.contactMethod
        );

        return res.status(200).json({
            success: true,
            message: "Bouncer contact tracked successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Get Contacted Bouncers
export const getContactedBouncerList = async (req, res, next) => {
    try {
        const result = await getContactedBouncers(req.user._id);

        return res.status(200).json({
            success: true,
            message: "Contacted Bouncers fetched successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Create Job
export const createJob = async (req, res, next) => {
    try {
        const job = await createRecruiterJob(
            req.user._id,
            req.body
        );

        return res.status(201).json({
            success: true,
            message: "Job saved  successfully",
            data: job
        });
    } catch (error) {
        next(error);
    }
};

// Get My Jobs
export const getMyJobs = async (req, res, next) => {
    try {
        const result = await getRecruiterJobs(
            req.user._id,
            req.query
        );

        return res.status(200).json({
            success: true,
            message: "Recruiter jobs fetched successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Get Job Details
export const getJobDetails = async (req, res, next) => {
    try {
        const job = await getRecruiterJobDetails(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Job details fetched successfully",
            data: job
        });
    } catch (error) {
        next(error);
    }
};

// Update Job
export const updateJob = async (req, res, next) => {
    try {
        const job = await updateRecruiterJob(
            req.user._id,
            req.params.id,
            req.body
        );

        return res.status(200).json({
            success: true,
            message: "Job updated successfully",
            data: job
        });
    } catch (error) {
        next(error);
    }
};

// Publish Job
export const publishJob = async (req, res, next) => {
    try {
        const job = await publishRecruiterJob(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Job published successfully",
            data: job
        });
    } catch (error) {
        next(error);
    }
};

// Close Job
export const closeJob = async (req, res, next) => {
    try {
        const job = await closeRecruiterJob(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Job closed successfully",
            data: job
        });
    } catch (error) {
        next(error);
    }
};

// Delete Draft Job
export const deleteDraftJob = async (req, res, next) => {
    try {
        await deleteRecruiterDraftJob(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Draft job deleted successfully"
        });
    } catch (error) {
        next(error);
    }
};

// Get Job Applicants
export const getApplicants = async (req, res, next) => {
    try {
        const result = await getJobApplicants(
            req.user._id,
            req.params.id,
            req.query
        );

        return res.status(200).json({
            success: true,
            message: "Applicants fetched successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Update Applicant Status
export const changeApplicantStatus = async (req, res, next) => {
    try {
        const application = await updateApplicantStatus(
            req.user._id,
            req.params.applicationId,
            req.body.status
        );

        return res.status(200).json({
            success: true,
            message: "Applicant status updated successfully",
            data: application
        });
    } catch (error) {
        next(error);
    }
};

// Recruiter Dashboard Statistics
export const getDashboardStats = async (req, res, next) => {
    try {
        const stats = await getRecruiterDashboardStats(req.user._id);

        return res.status(200).json({
            success: true,
            message: "Dashboard statistics fetched successfully",
            data: stats
        });
    } catch (error) {
        next(error);
    }
};
