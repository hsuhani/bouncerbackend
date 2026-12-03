
import mongoose from "mongoose";


// ========================================
// BOOKED PERIOD SUB-SCHEMA
// ========================================

const bookedPeriodSchema = new mongoose.Schema(
    {
        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            required: true,

            validate: {
                validator: function (value) {
                    return value >= this.startDate;
                },

                message: "End date cannot be before start date"
            }
        },

        // Private assignment information
        privateAssignmentNote: {
            type: String,
            trim: true,
            maxlength: 300,
            default: ""
        },

        // Hide employer details from other recruiters
        hideEmployerDetails: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);


// ========================================
// MAIN AVAILABILITY SCHEMA
// ========================================

const availabilitySchema = new mongoose.Schema(
    {
        // Link with existing User model
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        // Current work availability
        currentStatus: {
            type: String,

            enum: [
                "AVAILABLE",
                "BOOKED",
                "UNAVAILABLE"
            ],

            default: "AVAILABLE"
        },

        // Multiple booked periods
        bookedPeriods: {
            type: [bookedPeriodSchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);


// ========================================
// CREATE MODEL
// ========================================

const Availability = mongoose.model(
    "Availability",
    availabilitySchema
);

export default Availability;
