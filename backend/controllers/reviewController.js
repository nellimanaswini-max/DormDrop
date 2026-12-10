const Review = require("../models/Review");
const User = require("../models/User");
const Listing = require("../models/Listing");

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Recalculates and persists averageRating + reviewsCount on a Listing document.
 * Returns { averageRating, reviewsCount } with the 4.0 baseline when count === 0.
 */
const recalculateListing = async (listingId) => {
    const allReviews = await Review.find({ listing: listingId }).select("rating");
    const reviewsCount = allReviews.length;
    const averageRating =
        reviewsCount > 0
            ? Math.round(
                  (allReviews.reduce((sum, r) => sum + r.rating, 0) / reviewsCount) * 10
              ) / 10
            : 4.0;

    await Listing.findByIdAndUpdate(listingId, { averageRating, reviewsCount });
    return { averageRating, reviewsCount };
};

/**
 * Recalculates and persists averageRating + reviewsCount on a User (seller) document.
 * Aggregates across ALL reviews for that seller's listings.
 * Returns { averageRating, reviewsCount } with the 4.0 baseline when count === 0.
 */
const recalculateSeller = async (sellerId) => {
    const allReviews = await Review.find({ seller: sellerId }).select("rating");
    const reviewsCount = allReviews.length;
    const averageRating =
        reviewsCount > 0
            ? Math.round(
                  (allReviews.reduce((sum, r) => sum + r.rating, 0) / reviewsCount) * 10
              ) / 10
            : 4.0;

    await User.findByIdAndUpdate(sellerId, { averageRating, reviewsCount });
    return { averageRating, reviewsCount };
};

// ── Controllers ───────────────────────────────────────────────────────────────

/**
 * GET /api/reviews/listing/:listingId  (public)
 * Returns all reviews for a specific product, plus that product's rating summary.
 */
const getListingReviews = async (req, res) => {
    try {
        const { listingId } = req.params;

        const listing = await Listing.findById(listingId).select(
            "averageRating reviewsCount"
        );
        if (!listing) {
            return res.status(404).json({ message: "Listing not found." });
        }

        const reviews = await Review.find({ listing: listingId })
            .populate("reviewer", "name avatar campus")
            .sort({ createdAt: -1 });

        const averageRating =
            listing.reviewsCount === 0 ? 4.0 : listing.averageRating;

        res.status(200).json({
            reviews,
            averageRating,
            reviewsCount: listing.reviewsCount,
        });
    } catch (error) {
        console.error("Get Listing Reviews Error:", error.message);
        res.status(500).json({ message: "Server error while fetching reviews." });
    }
};

/**
 * GET /api/reviews/seller/:sellerId  (public)
 * Returns all reviews received by a seller across all their listings,
 * plus the seller's overall rating summary.
 * Each review is populated with reviewer info AND the listing title.
 */
const getSellerReviews = async (req, res) => {
    try {
        const { sellerId } = req.params;

        const seller = await User.findById(sellerId).select(
            "averageRating reviewsCount"
        );
        if (!seller) {
            return res.status(404).json({ message: "Seller not found." });
        }

        const reviews = await Review.find({ seller: sellerId })
            .populate("reviewer", "name avatar campus")
            .populate("listing", "title image")
            .sort({ createdAt: -1 });

        const averageRating =
            seller.reviewsCount === 0 ? 4.0 : seller.averageRating;

        res.status(200).json({
            reviews,
            averageRating,
            reviewsCount: seller.reviewsCount,
        });
    } catch (error) {
        console.error("Get Seller Reviews Error:", error.message);
        res.status(500).json({ message: "Server error while fetching reviews." });
    }
};

/**
 * POST /api/reviews  (protected)
 * Always creates a NEW review document for a product.
 * Multiple reviews from the same buyer on the same product are allowed.
 */
const submitReview = async (req, res) => {
    try {
        const { listingId, rating, comment } = req.body;

        if (!listingId) {
            return res.status(400).json({ message: "listingId is required." });
        }

        const parsedRating = Number(rating);
        if (!parsedRating || parsedRating < 1 || parsedRating > 5) {
            return res.status(400).json({
                message: "Rating must be a number between 1 and 5.",
            });
        }

        const listing = await Listing.findById(listingId);
        if (!listing) {
            return res.status(404).json({ message: "Listing not found." });
        }

        // Prevent the listing owner from reviewing their own product
        if (String(listing.seller) === String(req.user._id)) {
            return res.status(400).json({
                message: "You cannot review your own listing.",
            });
        }

        // Always create a new document — no upsert, multiple reviews are allowed
        const review = await Review.create({
            listing: listingId,
            seller: listing.seller,
            reviewer: req.user._id,
            rating: parsedRating,
            comment: (comment || "").trim().slice(0, 500),
        });

        await review.populate("reviewer", "name avatar campus");

        // Recalculate both the product's rating and the seller's overall rating
        const listingStats = await recalculateListing(listingId);
        await recalculateSeller(listing.seller);

        res.status(201).json({
            message: "Product review posted!",
            review,
            averageRating: listingStats.averageRating,
            reviewsCount: listingStats.reviewsCount,
        });
    } catch (error) {
        console.error("Submit Review Error:", error.message);
        res.status(500).json({ message: "Server error while submitting review." });
    }
};

/**
 * PUT /api/reviews/:reviewId  (protected)
 * Reviewer edits their own review.
 * Recalculates both the product's and the seller's ratings.
 */
const editReview = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const { rating, comment } = req.body;

        const review = await Review.findById(reviewId);
        if (!review) {
            return res.status(404).json({ message: "Review not found." });
        }

        if (String(review.reviewer) !== String(req.user._id)) {
            return res.status(403).json({
                message: "You can only edit your own reviews.",
            });
        }

        const parsedRating = Number(rating);
        if (!parsedRating || parsedRating < 1 || parsedRating > 5) {
            return res.status(400).json({
                message: "Rating must be a number between 1 and 5.",
            });
        }

        review.rating = parsedRating;
        review.comment = (comment || "").trim().slice(0, 500);
        await review.save();

        await review.populate("reviewer", "name avatar campus");

        const listingStats = await recalculateListing(review.listing);
        await recalculateSeller(review.seller);

        res.status(200).json({
            message: "Review updated successfully.",
            review,
            averageRating: listingStats.averageRating,
            reviewsCount: listingStats.reviewsCount,
        });
    } catch (error) {
        console.error("Edit Review Error:", error.message);
        res.status(500).json({ message: "Server error while editing review." });
    }
};

/**
 * POST /api/reviews/:reviewId/reply  (protected)
 * Seller adds or updates their inline reply on a review.
 */
const addSellerReply = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const { text } = req.body;

        if (!text || !text.trim()) {
            return res.status(400).json({ message: "Reply text cannot be empty." });
        }

        const review = await Review.findById(reviewId);
        if (!review) {
            return res.status(404).json({ message: "Review not found." });
        }

        if (String(review.seller) !== String(req.user._id)) {
            return res.status(403).json({
                message: "Only the seller can reply to this review.",
            });
        }

        review.sellerReply = {
            text: text.trim().slice(0, 500),
            repliedAt: new Date(),
        };
        await review.save();

        await review.populate("reviewer", "name avatar campus");

        res.status(200).json({
            message: "Reply posted.",
            review,
        });
    } catch (error) {
        console.error("Seller Reply Error:", error.message);
        res.status(500).json({ message: "Server error while posting reply." });
    }
};

module.exports = {
    getListingReviews,
    getSellerReviews,
    submitReview,
    editReview,
    addSellerReply,
};
