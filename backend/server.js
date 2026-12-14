// MUST be first — every module below reads process.env at require-time.
const dotenv = require("dotenv");
dotenv.config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const listingRoutes = require("./routes/listingRoutes");
const conversationRoutes = require("./routes/conversationRoutes");
const messageRoutes = require("./routes/messageRoutes");
const favoriteRoutes = require("./routes/favoriteRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const adminRoutes = require("./routes/adminRoutes");
const aiRoutes = require("./routes/aiRoutes");

connectDB().then(async () => {
  // Drop the old unique index that prevented multiple reviews per buyer.
  // Safe to call even if the index no longer exists — Mongoose swallows the error.
  try {
    const mongoose = require("mongoose");
    const reviewColl = mongoose.connection.collection("reviews");
    await reviewColl.dropIndex("reviewer_1_seller_1");
    console.log("✅ Dropped legacy unique review index");
  } catch (_) {
    // Index already gone or never existed — nothing to do.
  }
});

const app = express();

// ── CORS ─────────────────────────────────────────────────────────────────────
// Reads CLIENT_URL, which may contain a single origin or a comma-separated
// list (e.g. "http://localhost:5173,https://dormdrop.vercel.app").
// Falls back to local dev origins when unset so `npm run dev` keeps working.
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const devOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
];

const corsOptions = {
  origin(origin, callback) {
    // Non-browser tools (curl, Render health checks) send no Origin header.
    if (!origin) return callback(null, true);

    const permitted =
      allowedOrigins.includes(origin) || devOrigins.includes(origin);

    if (permitted) return callback(null, true);

    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
};

app.use(cors(corsOptions));

// Allow larger JSON payloads for listing images
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ── Health check for Render / uptime monitors ────────────────────────────────
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// ── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);

app.get("/", (req, res) => {
  res.send("🚀 DormDrop Backend is Running!");
});

// ── Unknown API routes return clean JSON, not an HTML stack trace ────────────
app.use("/api", (req, res) => {
  res.status(404).json({ message: "API route not found." });
});

// ── Global error handler ──────────────────────────────────────────────────────
// Mounted after all routes so unhandled errors (including Multer limits)
// return clean JSON instead of crashing the process or leaking stack traces.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  // Multer enforces the 5 MB upload cap — surface it as a readable 400.
  if (err && err.name === "MulterError") {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";
    return res.status(tooLarge ? 413 : 400).json({
      message: tooLarge
        ? "Image must be smaller than 5 MB."
        : "Image upload rejected. Please try a different file.",
    });
  }

  // CORS rejections raised by the origin callback land here.
  if (err && err.message && err.message.includes("not allowed by CORS")) {
    return res.status(403).json({ message: "Origin not allowed by CORS." });
  }

  console.error("Unhandled server error:", err.message);

  res.status(500).json({
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error."
        : `Internal server error: ${err.message}`,
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
