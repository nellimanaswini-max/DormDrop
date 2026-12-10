const Message = require("../models/Message");
const Conversation = require("../models/Conversation");

const sendMessage = async (req, res) => {
  try {
    const { conversationId, text } = req.body;

    if (!conversationId || !text?.trim()) {
      return res.status(400).json({
        message: "Conversation ID and message are required.",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    const userId = req.user._id.toString();

    const isParticipant =
      conversation.buyer.toString() === userId ||
      conversation.seller.toString() === userId;

    if (!isParticipant) {
      return res.status(403).json({
        message: "You are not part of this conversation.",
      });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      text: text.trim(),
      read: false,
    });

    conversation.lastMessage = text.trim();
    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate(
      "sender",
      "name avatar"
    );

    res.status(201).json({
      message: populatedMessage,
    });
  } catch (error) {
    console.error("Send Message Error:", error.message);

    res.status(500).json({
      message: "Server error while sending message.",
    });
  }
};

const getMessages = async (req, res) => {
  try {
    const conversation = await Conversation.findById(
      req.params.conversationId
    );

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    const userId = req.user._id.toString();

    const isParticipant =
      conversation.buyer.toString() === userId ||
      conversation.seller.toString() === userId;

    if (!isParticipant) {
      return res.status(403).json({
        message: "You are not part of this conversation.",
      });
    }

    await Message.updateMany(
      {
        conversation: req.params.conversationId,
        sender: { $ne: req.user._id },
        read: false,
      },
      { $set: { read: true } }
    );

    const messages = await Message.find({
      conversation: req.params.conversationId,
    })
      .populate("sender", "name avatar")
      .sort({ createdAt: 1 });

    res.status(200).json({
      count: messages.length,
      messages,
    });
  } catch (error) {
    console.error("Get Messages Error:", error.message);

    res.status(500).json({
      message: "Server error while fetching messages.",
    });
  }
};

const getUnreadCount = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      $or: [{ buyer: req.user._id }, { seller: req.user._id }],
    }).select("_id");

    const conversationIds = conversations.map((c) => c._id);

    if (conversationIds.length === 0) {
      return res.status(200).json({
        unreadCount: 0,
        latestMessage: null,
      });
    }

    const unreadQuery = {
      conversation: { $in: conversationIds },
      sender: { $ne: req.user._id },
      read: false,
    };

    const [unreadCount, latestMessage] = await Promise.all([
      Message.countDocuments(unreadQuery),
      Message.findOne(unreadQuery)
        .sort({ createdAt: -1 })
        .populate("sender", "name avatar"),
    ]);

    res.status(200).json({
      unreadCount,
      latestMessage,
    });
  } catch (error) {
    console.error("Get Unread Count Error:", error.message);

    res.status(500).json({
      message: "Server error while checking unread messages.",
    });
  }
};

const clearConversationMessages = async (req, res) => {
  try {
    const conversation = await Conversation.findById(
      req.params.conversationId
    );

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    const userId = req.user._id.toString();

    const isParticipant =
      conversation.buyer.toString() === userId ||
      conversation.seller.toString() === userId;

    if (!isParticipant) {
      return res.status(403).json({
        message: "You are not part of this conversation.",
      });
    }

    await Message.deleteMany({ conversation: req.params.conversationId });

    conversation.lastMessage = "";
    await conversation.save();

    res.status(200).json({
      message: "Chat cleared successfully.",
    });
  } catch (error) {
    console.error("Clear Conversation Error:", error.message);

    res.status(500).json({
      message: "Server error while clearing chat.",
    });
  }
};

module.exports = {
  sendMessage,
  getMessages,
  getUnreadCount,
  clearConversationMessages,
};