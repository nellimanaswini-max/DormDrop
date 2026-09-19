const express = require("express");
const {
  getOrCreateConversation,
  getMyConversations,
} = require("../controllers/conversationController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", protect, getMyConversations);
router.post("/", protect, getOrCreateConversation);

module.exports = router;