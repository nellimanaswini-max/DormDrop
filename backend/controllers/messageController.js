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

module.exports = {
  sendMessage,
  getMessages,
};