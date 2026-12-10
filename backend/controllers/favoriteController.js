const User = require("../models/User");
const Listing = require("../models/Listing");

/**
 * GET /api/favorites
 * Returns the array of favorited listing IDs for the logged-in user.
 */
const getFavorites = async (req, res) => {
    try {
        // req.user is the full Mongoose document attached by protect middleware.
        // favorites may be undefined on existing accounts that pre-date the field,
        // so we fall back to an empty array.
        const favorites = req.user.favorites || [];

        res.status(200).json({ favorites });
    } catch (error) {
        console.error("Get Favorites Error:", error.message);

        res.status(500).json({
            message: "Server error while fetching favorites.",
        });
    }
};

/**
 * POST /api/favorites/:listingId
 * Toggles the given listing in the user's favorites array.
 * Returns the updated favorites array.
 */
const toggleFavorite = async (req, res) => {
    try {
        const { listingId } = req.params;

        // Verify the listing exists before toggling.
        const listing = await Listing.findById(listingId);

        if (!listing) {
            return res.status(404).json({
                message: "Listing not found.",
            });
        }

        // Re-fetch the user so we have the mutable document
        // (req.user was selected with -password but is otherwise the full doc).
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        const alreadyFavorited = user.favorites.some(
            (id) => String(id) === String(listingId)
        );

        if (alreadyFavorited) {
            user.favorites = user.favorites.filter(
                (id) => String(id) !== String(listingId)
            );
        } else {
            user.favorites.push(listingId);
        }

        await user.save();

        res.status(200).json({ favorites: user.favorites });
    } catch (error) {
        console.error("Toggle Favorite Error:", error.message);

        res.status(500).json({
            message: "Server error while updating favorites.",
        });
    }
};

module.exports = { getFavorites, toggleFavorite };
