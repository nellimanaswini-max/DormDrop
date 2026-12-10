const express = require("express");
const {
    getListingReviews,
    getSellerReviews,
    submitReview,
    editReview,
    addSellerReply,
} = require("../controllers/reviewController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

// Public reads
router.get("/listing/:listingId", getListingReviews);
router.get("/seller/:sellerId",   getSellerReviews);

// Protected writes
router.post("/",                  protect, submitReview);
router.put("/:reviewId",          protect, editReview);
router.post("/:reviewId/reply",   protect, addSellerReply);

module.exports = router;
