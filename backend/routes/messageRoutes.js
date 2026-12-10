const express = require("express");
const {
  sendMessage,
  getMessages,
  getUnreadCount,
  clearConversationMessages,
} = require("../controllers/messageController");
const protect = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/unread/count", protect, getUnreadCount);
router.get("/:conversationId", protect, getMessages);
router.delete("/:conversationId", protect, clearConversationMessages);
router.post("/", protect, sendMessage);

module.exports = router;