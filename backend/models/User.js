const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        password: {
            type: String,
            required: true,
            minlength: 6,
        },

        campus: {
            type: String,
            required: true,
            trim: true,
        },

        residenceHall: {
            type: String,
            trim: true,
            default: "",
        },

        avatar: {
            type: String,
            default: "",
        },

        verified: {
            type: Boolean,
            default: false,
        },

        role: {
            type: String,
            enum: ["student", "admin"],
            default: "student",
        },

        rating: {
            type: Number,
            default: 5,
        },

        averageRating: {
            type: Number,
            default: 4.0,
        },

        reviewsCount: {
            type: Number,
            default: 0,
        },

        favorites: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Listing",
            },
        ],

        settings: {
            notifications: {
                messages: { type: Boolean, default: true },
                sound:    { type: Boolean, default: true },
                reviews:  { type: Boolean, default: true },
            },
            privacy: {
                showEmail:          { type: Boolean, default: true },
                showResidenceHall:  { type: Boolean, default: true },
                allowDirectMessages:{ type: Boolean, default: true },
            },
            payments: {
                upiId:           { type: String, trim: true, default: "" },
                preferredMethod: {
                    type: String,
                    enum: ["UPI", "Cash on Campus", "Bank Transfer"],
                    default: "UPI",
                },
                acceptingOffers: { type: Boolean, default: true },
            },
        },

        // ── Campus email verification ──────────────────────────────────────
        isCampusVerified: {
            type: Boolean,
            default: false,
        },

        verifiedCollegeEmail: {
            type: String,
            trim: true,
            lowercase: true,
            default: "",
        },

        campusVerificationOtpHash: {
            type: String,
            default: "",
        },

        campusVerificationOtpExpires: {
            type: Date,
            default: null,
        },

        campusVerificationEmailPending: {
            type: String,
            trim: true,
            lowercase: true,
            default: "",
        },
    },
    {
        timestamps: true,
    }
);

const User = mongoose.model("User", userSchema);

module.exports = User;