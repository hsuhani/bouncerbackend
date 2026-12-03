import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 80
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        phone: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

password: {
    type: String,
    minlength: 8,
    maxlength: 72,
    select: false,
    required: function () {
        return this.authProvider === "LOCAL";
    }
},

        dateOfBirth: {
    type: Date,
    required: function () {
        return this.role === "BOUNCER";
    }
},

        role: {
            type: String,
            enum: ["BOUNCER", "RECRUITER"],
            default: "BOUNCER"
        },

        isPhoneVerified: {
            type: Boolean,
            default: false
        },

        isActive: {
            type: Boolean,
            default: true
        },
        googleId: {
    type: String,
    sparse: true,
    unique: true
},


authProvider: {
    type: String,
    enum: ["LOCAL", "GOOGLE", "FACEBOOK"],
    default: "LOCAL"
}
    },
    { timestamps: true }
);


// Hash password before saving
userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;

    this.password = await bcrypt.hash(this.password, 12);
});

// Compare entered password with hashed password
userSchema.methods.comparePassword = async function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

export default User;