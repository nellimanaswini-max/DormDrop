const User = require("../models/User");
const Listing = require("../models/Listing");

/**
 * GET /api/favorites
 * Returns the logged-in user's favorited listing IDs, pruned of any
 * references to listings that no longer exist.
 */
const getFavorites = async (req, res) => {
    try {
        // Favorites may be undefined on accounts created before the field
        // existed, so fall back to an empty array.
        const favorites = Array.isArray(req.user.favorites)
            ? req.user.favorites.map((id) => String(id))
            : [];

        // Drop ids pointing at deleted listings — keeps the saved list clean
        // and guarantees the client only ever sees valid ids.
        const existing = await Listing.find({ _id: { $in: favorites } }).select(
            "_id"
        );
        const existingIds = new Set(existing.map((doc) => String(doc._id)));
        const validFavorites = favorites.filter((id) => existingIds.has(id));

        // Persist the pruned list once so stale refs don't linger in Mongo.
        if (validFavorites.length !== favorites.length) {
            await User.findByIdAndUpdate(req.user._id, {
                favorites: validFavorites,
            });
        }

        res.status(200).json({ favorites: validFavorites });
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

        const listing = await Listing.findById(listingId);

        if (!listing) {
            return res.status(404).json({
                message: "Listing not found.",
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        const alreadyFavorited = (user.favorites || []).some(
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
