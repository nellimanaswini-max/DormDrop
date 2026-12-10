const express = require("express");

const {
    createListing,
    getListings,
    getListingById,
    getMyListings,
    updateListing,
    deleteListing,
    updateListingStatus,
} = require("../controllers/listingController");

const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", getListings);

// MUST come before /:id
router.get("/mine", protect, getMyListings);

router.get("/:id", getListingById);

router.post("/", protect, createListing);

router.put("/:id", protect, updateListing);

router.patch("/:id/status", protect, updateListingStatus);

router.delete("/:id", protect, deleteListing);

module.exports = router;