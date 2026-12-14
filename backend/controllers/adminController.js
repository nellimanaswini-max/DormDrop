const User = require("../models/User");
const Listing = require("../models/Listing");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const Review = require("../models/Review");

// ── GET /api/admin/analytics ──────────────────────────────────────────────────
const getAnalytics = async (req, res) => {
    try {
        // ── Parallel aggregate queries ───────────────────────────────────
        const [
            totalUsers,
            verifiedStudents,
            totalListings,
            availableListings,
            soldListings,
            totalConversations,
            totalMessages,
            totalReviews,
            ratingAgg,
            campusUsers,
            campusListings,
            categoryListings,
            recentUsers,
            recentListings,
        ] = await Promise.all([
            // Overview counts
            User.countDocuments(),
            User.countDocuments({ isCampusVerified: true }),
            Listing.countDocuments(),
            Listing.countDocuments({ status: "Available" }),
            Listing.countDocuments({ status: "Sold" }),
            Conversation.countDocuments(),
            Message.countDocuments(),
            Review.countDocuments(),

            // Platform average rating (across all reviews)
            Review.aggregate([
                { $group: { _id: null, avg: { $avg: "$rating" } } },
            ]),

            // Users per campus
            User.aggregate([
                { $group: { _id: "$campus", count: { $sum: 1 } } },
                { $sort: { count: -1 } },
            ]),

            // Listings per campus
            Listing.aggregate([
                { $group: { _id: "$campus", count: { $sum: 1 } } },
                { $sort: { count: -1 } },
            ]),

            // Listings per category
            Listing.aggregate([
                { $group: { _id: "$category", count: { $sum: 1 } } },
                { $sort: { count: -1 } },
            ]),

            // Latest 20 registered users with their listing counts
            User.aggregate([
                { $sort: { createdAt: -1 } },
                { $limit: 20 },
                {
                    $lookup: {
                        from: "listings",
                        localField: "_id",
                        foreignField: "seller",
                        as: "listings",
                    },
                },
                {
                    $project: {
                        name: 1,
                        email: 1,
                        campus: 1,
                        isCampusVerified: 1,
                        role: 1,
                        createdAt: 1,
                        listingsCount: { $size: "$listings" },
                    },
                },
            ]),

            // Latest 20 listings
            Listing.find()
                .populate("seller", "name campus")
                .sort({ createdAt: -1 })
                .limit(20)
                .select("title price category campus status seller createdAt"),
        ]);

        // ── Most active users (by listings + messages) ────────────────────
        const activeBySent = await Message.aggregate([
            { $group: { _id: "$sender", sentCount: { $sum: 1 } } },
            { $sort: { sentCount: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "user",
                },
            },
            { $unwind: "$user" },
            {
                $project: {
                    name: "$user.name",
                    email: "$user.email",
                    campus: "$user.campus",
                    sentCount: 1,
                },
            },
        ]);

        // Build a merged campus breakdown (users + listings in one array)
        const campusMap = {};
        for (const { _id, count } of campusUsers) {
            if (_id) campusMap[_id] = { campus: _id, users: count, listings: 0 };
        }
        for (const { _id, count } of campusListings) {
            if (_id) {
                if (campusMap[_id]) campusMap[_id].listings = count;
                else campusMap[_id] = { campus: _id, users: 0, listings: count };
            }
        }
        const campusBreakdown = Object.values(campusMap).sort(
            (a, b) => b.users + b.listings - (a.users + a.listings)
        );

        const avgPlatformRating =
            ratingAgg.length > 0
                ? Math.round(ratingAgg[0].avg * 10) / 10
                : 4.0;

        res.status(200).json({
            overview: {
                totalUsers,
                verifiedStudents,
                totalListings,
                availableListings,
                soldListings,
                totalConversations,
                totalMessages,
                totalReviews,
                avgPlatformRating,
            },
            campusBreakdown,
            categoryBreakdown: categoryListings.map(({ _id, count }) => ({
                category: _id || "Uncategorised",
                count,
            })),
            recentUsers,
            recentListings,
            mostActiveUsers: activeBySent,
        });
    } catch (error) {
        console.error("Admin Analytics Error:", error.message);
        res.status(500).json({ message: "Failed to load analytics." });
    }
};

// ── GET /api/admin/users ──────────────────────────────────────────────────────
// Returns all users (paginated, 50 per page) with their listing counts.
const getAllUsers = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = 50;
        const skip = (page - 1) * limit;
        const q = (req.query.q || "").trim();

        const filter = q
            ? {
                  $or: [
                      { name: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
                      { email: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
                  ],
              }
            : {};

        const [users, total] = await Promise.all([
            User.aggregate([
                { $match: filter },
                { $sort: { createdAt: -1 } },
                { $skip: skip },
                { $limit: limit },
                {
                    $lookup: {
                        from: "listings",
                        localField: "_id",
                        foreignField: "seller",
                        as: "listings",
                    },
                },
                {
                    $project: {
                        name: 1, email: 1, campus: 1, residenceHall: 1,
                        isCampusVerified: 1, role: 1, createdAt: 1,
                        listingsCount: { $size: "$listings" },
                    },
                },
            ]),
            User.countDocuments(filter),
        ]);

        res.status(200).json({ users, total, page, pages: Math.ceil(total / limit) });
    } catch (error) {
        console.error("Admin Get Users Error:", error.message);
        res.status(500).json({ message: "Failed to fetch users." });
    }
};

// ── GET /api/admin/listings ───────────────────────────────────────────────────
const getAllListings = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = 50;
        const skip = (page - 1) * limit;
        const q = (req.query.q || "").trim();

        const filter = q
            ? { title: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }
            : {};

        const [listings, total] = await Promise.all([
            Listing.find(filter)
                .populate("seller", "name campus")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .select("title price category campus status seller createdAt image"),
            Listing.countDocuments(filter),
        ]);

        res.status(200).json({ listings, total, page, pages: Math.ceil(total / limit) });
    } catch (error) {
        console.error("Admin Get Listings Error:", error.message);
        res.status(500).json({ message: "Failed to fetch listings." });
    }
};

// ── DELETE /api/admin/listings/:id ────────────────────────────────────────────
const adminDeleteListing = async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id);

        if (!listing) {
            return res.status(404).json({ message: "Listing not found." });
        }

        await listing.deleteOne();

        // Clean up favorites referencing this listing.
        await User.updateMany({}, { $pull: { favorites: listing._id } });

        res.status(200).json({ message: "Listing removed by admin." });
    } catch (error) {
        console.error("Admin Delete Listing Error:", error.message);
        res.status(500).json({ message: "Failed to delete listing." });
    }
};

// ── PATCH /api/admin/users/:id/role ──────────────────────────────────────────
const updateUserRole = async (req, res) => {
    try {
        const { role } = req.body;

        if (!["student", "admin"].includes(role)) {
            return res.status(400).json({
                message: 'Role must be "student" or "admin".',
            });
        }

        // Prevent the acting admin from demoting themselves.
        if (String(req.params.id) === String(req.user._id)) {
            return res.status(400).json({
                message: "You cannot change your own role.",
            });
        }

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        user.role = role;
        await user.save();

        res.status(200).json({
            message: `User role updated to ${role}.`,
            user: { _id: user._id, name: user.name, email: user.email, role: user.role },
        });
    } catch (error) {
        console.error("Admin Update Role Error:", error.message);
        res.status(500).json({ message: "Failed to update user role." });
    }
};

module.exports = {
    getAnalytics,
    getAllUsers,
    getAllListings,
    adminDeleteListing,
    updateUserRole,
};
