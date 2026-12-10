const express = require("express");
const {
    registerUser,
    loginUser,
    getMe,
    searchUsers,
    updateProfile,
    updatePassword,
    updateSettings,
    sendCampusOtp,
    confirmCampusOtp,
} = require("../controllers/authController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", protect, getMe);
router.get("/search", protect, searchUsers);
router.put("/profile", protect, updateProfile);
router.put("/password", protect, updatePassword);
router.put("/settings", protect, updateSettings);
router.post("/verify-campus/send-otp", protect, sendCampusOtp);
router.post("/verify-campus/confirm-otp", protect, confirmCampusOtp);

module.exports = router;
