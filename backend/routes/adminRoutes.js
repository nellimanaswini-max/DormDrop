const express = require("express");
const {
    getAnalytics,
    getAllUsers,
    getAllListings,
    adminDeleteListing,
    updateUserRole,
} = require("../controllers/adminController");
const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/adminMiddleware");

const router = express.Router();

// All admin routes require authentication + admin role.
router.use(protect, adminOnly);

router.get("/analytics",         getAnalytics);
router.get("/users",             getAllUsers);
router.get("/listings",          getAllListings);
router.delete("/listings/:id",   adminDeleteListing);
router.patch("/users/:id/role",  updateUserRole);

module.exports = router;
