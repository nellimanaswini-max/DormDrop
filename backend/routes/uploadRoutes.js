const express = require("express");
const multer = require("multer");
const { uploadImage } = require("../controllers/uploadController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

// Memory storage — the buffer is streamed straight to Cloudinary,
// never written to the local disk.
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// POST /api/upload — multipart/form-data, field name "image"
router.post("/", protect, upload.single("image"), uploadImage);

module.exports = router;
