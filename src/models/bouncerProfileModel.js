import mongoose from "mongoose";


// Work Experience Schema
const workExperienceSchema = new mongoose.Schema(
    {
        companyName: {
            type: String,
            trim: true,
            maxlength: 120
        },

        venueName: {
            type: String,
            trim: true,
            maxlength: 120
        },

        jobPosition: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120
        },

        workLocation: {
            type: String,
            trim: true,
            maxlength: 120
        },

        startDate: {
            type: Date,
            required: true
        },

        endDate: {
            type: Date,
            default: null
        },

        currentlyWorkingHere: {
            type: Boolean,
            default: false
        },

        responsibilities: {
            type: String,
            trim: true,
            maxlength: 1000
        },

        description: {
            type: String,
            trim: true,
            maxlength: 2000
        }
    },
    { timestamps: true }
);


// Bouncer Profile Schema
const bouncerProfileSchema = new mongoose.Schema(
    {
        // Existing User model reference
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        professionalHeadline: {
            type: String,
            trim: true,
            maxlength: 150,
            default: ""
        },

        totalYearsExperience: {
            type: Number,
            min: 0,
            max: 60,
            default: 0
        },

        city: {
            type: String,
            trim: true,
            default: ""
        },

        state: {
            type: String,
            trim: true,
            default: ""
        },

        country: {
            type: String,
            default: "India"
        },

        pincode: {
            type: String,
            trim: true,
            default: ""
        },

        completeAddress: {
            type: String,
            trim: true,
            default: ""
        },

        professionalSummary: {
            type: String,
            trim: true,
            maxlength: 2000,
            default: ""
        },

        // Cloudinary Profile Photo
        profilePhoto: {
            url: {
                type: String,
                default: null
            },

            publicId: {
                type: String,
                default: null
            }
        },

        // Security Skills
        skills: {
            type: [String],
            default: []
        },

        // Multiple Work Experiences
        workExperience: {
            type: [workExperienceSchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);


bouncerProfileSchema.index({ city: 1, totalYearsExperience: 1 });
bouncerProfileSchema.index({ skills: 1, city: 1 });

const BouncerProfile = mongoose.model(
    "BouncerProfile",
    bouncerProfileSchema
);

export default BouncerProfile;