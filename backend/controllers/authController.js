const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { CAMPUSES } = require("../config/campuses");

// ── Nodemailer transporter ────────────────────────────────────────────────────
// Configured eagerly at module load so misconfigured environments fail fast
// rather than silently falling through to a code-leaking dev path.
const nodemailer = require("nodemailer");

const createTransporter = () => {
    const port = Number(process.env.SMTP_PORT) || 465;
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,   // true for 465 (SSL), false for 587 (STARTTLS)
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
};

// Lazily initialised on first use so the module can still load in environments
// where SMTP vars haven't been set yet — but sendCampusOtp will return 500.
let _transporter = null;
const getTransporter = () => {
    if (!_transporter) _transporter = createTransporter();
    return _transporter;
};

// ── Shared helper: build the normalised user payload sent to the client ────────
const buildUserPayload = (user) => ({
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    campus: user.campus,
    residenceHall: user.residenceHall,
    avatar: user.avatar,
    verified: user.verified,
    role: user.role || "student",
    rating: user.rating,
    averageRating: user.averageRating,
    reviewsCount: user.reviewsCount,
    settings: user.settings,
    isCampusVerified: user.isCampusVerified,
    verifiedCollegeEmail: user.verifiedCollegeEmail,
});

// ── Helper: elevate to admin if the email matches ADMIN_EMAIL env var ─────────
const maybeElevateAdmin = async (user) => {
    const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
    if (adminEmail && user.email.toLowerCase() === adminEmail && user.role !== "admin") {
        user.role = "admin";
        await user.save();
    }
};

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

        // Auto-elevate if this is the site owner's email.
        await maybeElevateAdmin(user);

        res.status(201).json({
            message: "Account created successfully!",
            user: buildUserPayload(user),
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

        // Auto-elevate if this is the site owner's email.
        await maybeElevateAdmin(user);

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
        // Return the normalised payload only — never the raw document, which
        // includes the campus OTP hash and other internal fields.
        res.status(200).json({ user: buildUserPayload(req.user) });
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
            // Only privacy-relevant fields are shared with other students —
            // notably settings.privacy (drives the contact-info toggles) and
            // never settings.payments (UPI handles).
            .select(
                "name email avatar campus residenceHall settings.privacy isCampusVerified"
            )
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
        const previousCampus = user.campus;

        user.name = name.trim();
        user.campus =
            campus !== undefined ? campus.trim() : user.campus;
        user.residenceHall =
            residenceHall !== undefined ? residenceHall.trim() : user.residenceHall;
        user.avatar = avatar !== undefined ? avatar : user.avatar;

        // If campus changed and the new campus doesn't match the verified email
        // domain, reset verification so it stays accurate.
        if (campus !== undefined && campus.trim() !== previousCampus) {
            const campusEntry = CAMPUSES.find((c) => c.value === campus.trim());
            const emailDomain = user.verifiedCollegeEmail
                ? user.verifiedCollegeEmail.split("@")[1] || ""
                : "";
            const domainStillMatches =
                campusEntry &&
                campusEntry.domains.length > 0 &&
                campusEntry.domains.some(
                    (d) => emailDomain === d || emailDomain.endsWith("." + d)
                );

            if (!domainStillMatches && user.isCampusVerified) {
                user.isCampusVerified = false;
                user.verifiedCollegeEmail = "";
            }
        }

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

        const user = await User.findById(req.user._id).select("+password");
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        const matches = await bcrypt.compare(currentPassword, user.password);
        if (!matches) {
            return res.status(401).json({ message: "Current password is incorrect." });
        }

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

// ── Campus Email Verification ──────────────────────────────────────────────────

/**
 * POST /api/auth/verify-campus/send-otp  (protect)
 * Validates the college email domain, generates a 6-digit OTP,
 * stores its SHA-256 hash + 10-min expiry, and delivers it via SMTP.
 *
 * SECURITY: The raw OTP is never returned in any API response or logged
 * in production. Only the SHA-256 hash is stored.
 */
const sendCampusOtp = async (req, res) => {
    try {
        const user = req.user;
        const collegeEmail = (req.body.collegeEmail || "").trim().toLowerCase();

        if (!collegeEmail) {
            return res.status(400).json({ message: "College email is required." });
        }

        // ── Require SMTP to be fully configured ──────────────────────────
        if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
            return res.status(500).json({
                message: "Email service is not configured on the server.",
            });
        }

        // ── Validate campus domain ────────────────────────────────────────
        const campusEntry = CAMPUSES.find((c) => c.value === user.campus);
        if (!campusEntry || campusEntry.domains.length === 0) {
            return res.status(400).json({
                message: `Email verification is not yet supported for "${user.campus}". Please contact support.`,
            });
        }

        const emailDomain = collegeEmail.split("@")[1] || "";
        const domainMatches = campusEntry.domains.some(
            (d) => emailDomain === d || emailDomain.endsWith("." + d)
        );

        if (!domainMatches) {
            const allowed = campusEntry.domains.map((d) => `@${d}`).join(" or ");
            return res.status(400).json({
                message: `That email doesn't match ${campusEntry.label}. Please use a ${allowed} address.`,
            });
        }

        // ── Generate OTP and store only its hash ─────────────────────────
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const otpHash = crypto.createHash("sha256").update(otp).digest("hex");
        const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        user.campusVerificationOtpHash = otpHash;
        user.campusVerificationOtpExpires = expires;
        user.campusVerificationEmailPending = collegeEmail;
        await user.save();

        // ── Send the email ────────────────────────────────────────────────
        try {
            await getTransporter().sendMail({
                from: `"DormDrop" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
                to: collegeEmail,
                subject: "Your DormDrop Campus Verification Code",
                text: [
                    `Your DormDrop campus verification code is: ${otp}`,
                    "",
                    "This code expires in 10 minutes.",
                    "If you did not request this, you can safely ignore this email.",
                ].join("\n"),
                html: `
                  <div style="font-family:sans-serif;max-width:460px;margin:auto;color:#1c1917">
                    <h2 style="margin-bottom:4px">DormDrop Campus Verification</h2>
                    <p style="color:#78716c;margin-top:0">
                      Verify your <strong>${campusEntry.label}</strong> student email to earn your
                      Verified Student badge on the marketplace.
                    </p>
                    <div style="background:#f5f5f4;border-radius:12px;padding:24px;text-align:center;margin:24px 0">
                      <p style="font-size:13px;color:#78716c;margin:0 0 8px">Your verification code</p>
                      <div style="font-size:40px;font-weight:900;letter-spacing:12px;color:#1c1917">
                        ${otp}
                      </div>
                      <p style="font-size:12px;color:#a8a29e;margin:12px 0 0">Expires in 10 minutes</p>
                    </div>
                    <p style="font-size:12px;color:#a8a29e">
                      If you did not request this, you can safely ignore this email.
                    </p>
                  </div>
                `,
            });
        } catch (mailError) {
            // Clear the stale pending OTP so the user isn't left with an unusable code.
            user.campusVerificationOtpHash = "";
            user.campusVerificationOtpExpires = null;
            user.campusVerificationEmailPending = "";
            await user.save();

            console.error("Campus OTP mail delivery failed:", mailError.message);
            return res.status(500).json({
                message: "Failed to send verification email. Please check the email address and try again.",
            });
        }

        // Log only the recipient (never the OTP) for audit purposes.
        console.log(`[Campus OTP] Code delivered to ${collegeEmail}`);

        return res.status(200).json({
            message: "Verification code sent to your college email.",
        });
    } catch (error) {
        console.error("Send Campus OTP Error:", error.message);
        res.status(500).json({ message: "Server error while sending verification code." });
    }
};

/**
 * POST /api/auth/verify-campus/confirm-otp  (protect)
 * Validates the submitted OTP against the stored hash and marks the user verified.
 */
const confirmCampusOtp = async (req, res) => {
    try {
        const user = req.user;
        const otp = String(req.body.otp || "").trim();

        if (!otp) {
            return res.status(400).json({ message: "Verification code is required." });
        }

        if (!user.campusVerificationOtpHash || !user.campusVerificationOtpExpires) {
            return res.status(400).json({
                message: "No pending verification. Please request a new code.",
            });
        }

        if (new Date() > user.campusVerificationOtpExpires) {
            // Clear expired OTP
            user.campusVerificationOtpHash = "";
            user.campusVerificationOtpExpires = null;
            user.campusVerificationEmailPending = "";
            await user.save();
            return res.status(400).json({
                message: "Verification code has expired. Please request a new one.",
            });
        }

        const submittedHash = crypto.createHash("sha256").update(otp).digest("hex");
        if (submittedHash !== user.campusVerificationOtpHash) {
            return res.status(400).json({ message: "Incorrect verification code." });
        }

        // Mark verified and clear OTP fields
        user.isCampusVerified = true;
        user.verifiedCollegeEmail = user.campusVerificationEmailPending;
        user.campusVerificationOtpHash = "";
        user.campusVerificationOtpExpires = null;
        user.campusVerificationEmailPending = "";
        await user.save();

        res.status(200).json({
            message: "Campus verified successfully!",
            user: buildUserPayload(user),
        });
    } catch (error) {
        console.error("Confirm Campus OTP Error:", error.message);
        res.status(500).json({ message: "Server error while confirming verification code." });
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
    sendCampusOtp,
    confirmCampusOtp,
};
