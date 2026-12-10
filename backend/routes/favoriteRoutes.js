const express = require("express");
const { getFavorites, toggleFavorite } = require("../controllers/favoriteController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

// All favorites routes require authentication.
router.get("/", protect, getFavorites);
router.post("/:listingId", protect, toggleFavorite);

module.exports = router;
