const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
    {
        // The listing being reviewed (required — reviews are product-level now)
        listing: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Listing",
            required: true,
        },

        // Denormalised seller reference so we can query all reviews for a seller
        // without joining through Listing every time.
        seller: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        reviewer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
        },

        comment: {
            type: String,
            trim: true,
            maxlength: 500,
            default: "",
        },

        sellerReply: {
            text: {
                type: String,
                trim: true,
                maxlength: 500,
                default: "",
            },
            repliedAt: {
                type: Date,
                default: null,
            },
        },
    },
    {
        timestamps: true,
    }
);

// NOTE: The old unique compound index { reviewer: 1, seller: 1 } has been
// intentionally removed.  Multiple reviews per buyer per product are now allowed.
// If that index exists in your MongoDB collection, drop it once with:
//   db.reviews.dropIndex("reviewer_1_seller_1")

const Review = mongoose.model("Review", reviewSchema);

module.exports = Review;
