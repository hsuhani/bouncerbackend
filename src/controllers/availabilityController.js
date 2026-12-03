
import Availability from "../models/availabilityModel.js";


// ========================================
// COMMON HELPER
// GET OR CREATE AVAILABILITY
// ========================================

const getOrCreateAvailability = async (userId) => {

    const availability = await Availability.findOneAndUpdate(

        { userId },

        {
            $setOnInsert: {
                userId
            }
        },

        {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
            runValidators: true
        }

    );

    return availability;
};


// ========================================
// 1. GET BOUNCER AVAILABILITY
// GET /api/bouncer/availability
// ========================================

export const getAvailability = async (req, res, next) => {

    try {

        const availability = await getOrCreateAvailability(
            req.user._id
        );


        return res.status(200).json({

            success: true,

            message: "Availability fetched successfully",

            data: {

                currentStatus: availability.currentStatus,

                bookedPeriods: availability.bookedPeriods,

                createdAt: availability.createdAt,

                updatedAt: availability.updatedAt

            }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 2. UPDATE CURRENT AVAILABILITY STATUS
// PATCH /api/bouncer/availability
// ========================================

export const updateAvailability = async (req, res, next) => {

    try {

        const userId = req.user._id;

        const { currentStatus } = req.body;


        // Allowed availability statuses
        const allowedStatuses = [
            "AVAILABLE",
            "BOOKED",
            "UNAVAILABLE"
        ];


        // Validate status
        if (!allowedStatuses.includes(currentStatus)) {

            return res.status(400).json({

                success: false,

                message: "Invalid availability status",

                allowedStatuses

            });

        }


        // Update availability
        const availability = await Availability.findOneAndUpdate(

            { userId },

            {
                $set: {
                    currentStatus
                },

                $setOnInsert: {
                    userId
                }
            },

            {
                new: true,
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }

        );


        return res.status(200).json({

            success: true,

            message: "Availability status updated successfully",

            data: {

                currentStatus: availability.currentStatus

            }

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 3. ADD BOOKED DATE PERIOD
// POST /api/bouncer/availability/booked-dates
// ========================================

export const addBookedDates = async (req, res, next) => {

    try {

        const userId = req.user._id;

        const {
            startDate,
            endDate,
            privateAssignmentNote,
            hideEmployerDetails
        } = req.body;


        // Check required dates
        if (!startDate || !endDate) {

            return res.status(400).json({

                success: false,

                message: "Start date and end date are required"

            });

        }


        // Convert dates
        const start = new Date(startDate);

        const end = new Date(endDate);


        // Validate date format
        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime())
        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid date format"

            });

        }


        // End date must not be before start date
        if (end < start) {

            return res.status(400).json({

                success: false,

                message: "End date cannot be before start date"

            });

        }


        // Validate private note
        if (
            privateAssignmentNote !== undefined &&
            (
                typeof privateAssignmentNote !== "string" ||
                privateAssignmentNote.length > 300
            )
        ) {

            return res.status(400).json({

                success: false,

                message: "Private assignment note must be a string with maximum 300 characters"

            });

        }


        // Validate privacy option
        if (
            hideEmployerDetails !== undefined &&
            typeof hideEmployerDetails !== "boolean"
        ) {

            return res.status(400).json({

                success: false,

                message: "hideEmployerDetails must be true or false"

            });

        }


        // Get or create availability
        const availability = await getOrCreateAvailability(userId);


        // Check overlapping booked dates
        const overlappingPeriod = availability.bookedPeriods.find(
            period =>
                start <= period.endDate &&
                end >= period.startDate
        );


        if (overlappingPeriod) {

            return res.status(409).json({

                success: false,

                message: "These dates overlap with an existing booked period"

            });

        }


        // Add new booked period
        availability.bookedPeriods.push({

            startDate: start,

            endDate: end,

            privateAssignmentNote:
                privateAssignmentNote?.trim() || "",

            hideEmployerDetails:
                hideEmployerDetails !== undefined
                    ? hideEmployerDetails
                    : true

        });


        await availability.save();


        // Return newly created period
        const newPeriod = availability.bookedPeriods[
            availability.bookedPeriods.length - 1
        ];


        return res.status(201).json({

            success: true,

            message: "Booked dates added successfully",

            data: newPeriod

        });

    } catch (error) {

        next(error);

    }

};


// ========================================
// 4. DELETE BOOKED DATE PERIOD
// DELETE /api/bouncer/availability/booked-dates/:periodId
// ========================================

export const deleteBookedDates = async (req, res, next) => {

    try {

        const userId = req.user._id;

        const { periodId } = req.params;


        // Find Bouncer availability
        const availability = await Availability.findOne({

            userId

        });


        if (!availability) {

            return res.status(404).json({

                success: false,

                message: "Availability record not found"

            });

        }


        // Find booked period
        const bookedPeriod = availability.bookedPeriods.id(
            periodId
        );


        if (!bookedPeriod) {

            return res.status(404).json({

                success: false,

                message: "Booked date period not found"

            });

        }


        // Delete booked period
        bookedPeriod.deleteOne();


        await availability.save();


        return res.status(200).json({

            success: true,

            message: "Booked dates deleted successfully",

            data: {

                currentStatus: availability.currentStatus,

                bookedPeriods: availability.bookedPeriods

            }

        });

    } catch (error) {

        next(error);

    }

};
