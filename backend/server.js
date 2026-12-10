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

app.use(cors());

// Allow larger JSON payloads for listing images
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/conversations", conversationRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/upload", uploadRoutes);
const PORT = process.env.PORT || 5000;

app.get("/", (req, res) => {
  res.send("🚀 DormDrop Backend is Running!");
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});