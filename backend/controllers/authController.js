const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ── Shared helper: build the normalised user payload sent to the client ────────
// Always includes settings so localStorage / currentUser state stays complete.
const buildUserPayload = (user) => ({
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    campus: user.campus,
    residenceHall: user.residenceHall,
    avatar: user.avatar,
    verified: user.verified,
    rating: user.rating,
    averageRating: user.averageRating,
    reviewsCount: user.reviewsCount,
    settings: user.settings,
});

// ── Auth ───────────────────────────────────────────────────────────────────────

const registerUser = async (req, res) => {
    try {
        const { name, email, password, campus, residenceHall } = req.body;

        if (!name || !email || !password || !campus) {
            return res.status(400).json({
                message: "Please fill in all required fields.",
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "User already exists." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            campus,
            residenceHall,
        });

        res.status(201).json({
            message: "Account created successfully!",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                campus: user.campus,
                residenceHall: user.residenceHall,
            },
        });
    } catch (error) {
        console.error("Register Error:", error.message);
        res.status(500).json({ message: "Server error while creating account." });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password.",
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const passwordMatches = await bcrypt.compare(password, user.password);
        if (!passwordMatches) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(200).json({
            message: "Login successful!",
            token,
            user: buildUserPayload(user),
        });
    } catch (error) {
        console.error("Login Error:", error.message);
        res.status(500).json({ message: "Server error while logging in." });
    }
};

const getMe = async (req, res) => {
    try {
        res.status(200).json({ user: req.user });
    } catch (error) {
        console.error("Get User Error:", error.message);
        res.status(500).json({ message: "Server error while fetching user." });
    }
};

const searchUsers = async (req, res) => {
    try {
        const q = (req.query.q || "").trim();
        if (!q) return res.status(200).json({ users: [] });

        const regex = new RegExp(
            q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            "i"
        );

        const users = await User.find({
            _id: { $ne: req.user._id },
            $or: [{ name: regex }, { email: regex }],
        })
            .select("name email avatar campus residenceHall settings")
            .limit(10);

        res.status(200).json({ users });
    } catch (error) {
        console.error("Search Users Error:", error.message);
        res.status(500).json({ message: "Server error while searching users." });
    }
};

const updateProfile = async (req, res) => {
    try {
        const { name, campus, residenceHall, avatar } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: "Name cannot be empty." });
        }

        const user = req.user;

        user.name = name.trim();
        user.campus =
            campus !== undefined ? campus.trim() : user.campus;
        user.residenceHall =
            residenceHall !== undefined ? residenceHall.trim() : user.residenceHall;
        user.avatar = avatar !== undefined ? avatar : user.avatar;

        await user.save();

        res.status(200).json({
            message: "Profile updated successfully.",
            user: buildUserPayload(user),
        });
    } catch (error) {
        console.error("Update Profile Error:", error.message);
        res.status(500).json({ message: "Server error while updating profile." });
    }
};

// ── Password & Security ────────────────────────────────────────────────────────

const updatePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Current password and new password are required.",
            });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({
                message: "New password must be at least 6 characters.",
            });
        }

        // Re-fetch with password field (protect middleware selects -password)
        const user = await User.findById(req.user._id).select("+password");
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        const matches = await bcrypt.compare(currentPassword, user.password);
        if (!matches) {
            return res.status(401).json({ message: "Current password is incorrect." });
        }

        // Hash directly — no pre-save hook in this schema
        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        res.status(200).json({ message: "Password updated successfully." });
    } catch (error) {
        console.error("Update Password Error:", error.message);
        res.status(500).json({ message: "Server error while updating password." });
    }
};

// ── User Settings ──────────────────────────────────────────────────────────────

const updateSettings = async (req, res) => {
    try {
        const { notifications, privacy, payments } = req.body;

        const user = req.user;

        // Merge each sub-object individually so partial updates are safe
        if (notifications && typeof notifications === "object") {
            user.settings.notifications = {
                ...user.settings.notifications.toObject?.() ?? user.settings.notifications,
                ...notifications,
            };
        }

        if (privacy && typeof privacy === "object") {
            user.settings.privacy = {
                ...user.settings.privacy.toObject?.() ?? user.settings.privacy,
                ...privacy,
            };
        }

        if (payments && typeof payments === "object") {
            user.settings.payments = {
                ...user.settings.payments.toObject?.() ?? user.settings.payments,
                ...payments,
            };
        }

        // Mark nested mixed path as modified so Mongoose detects the change
        user.markModified("settings");
        await user.save();

        res.status(200).json({
            message: "Settings updated.",
            user: buildUserPayload(user),
        });
    } catch (error) {
        console.error("Update Settings Error:", error.message);
        res.status(500).json({ message: "Server error while updating settings." });
    }
};

module.exports = {
    registerUser,
    loginUser,
    getMe,
    searchUsers,
    updateProfile,
    updatePassword,
    updateSettings,
};
