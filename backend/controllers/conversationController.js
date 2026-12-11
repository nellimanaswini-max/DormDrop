const Conversation = require("../models/Conversation");
const Listing = require("../models/Listing");
const User = require("../models/User");

// Shared populate projection for conversation participants. Includes
// settings.privacy (drives the Contact Info show-email / show-hall toggles)
// and isCampusVerified (drives the Verified Student badge) — but never
// settings.payments or any other private user state.
const PARTICIPANT_FIELDS =
    "name email avatar campus residenceHall verified settings.privacy isCampusVerified";

const getOrCreateConversation = async (req, res) => {
  try {
    const { listingId, recipientId } = req.body;

    if (!listingId && !recipientId) {
      return res.status(400).json({
        message: "Listing ID or Recipient ID is required.",
      });
    }

    // Flow A: Starting conversation from a specific listing
    if (listingId) {
      const listing = await Listing.findById(listingId);

      if (!listing) {
        return res.status(404).json({
          message: "Listing not found.",
        });
      }

      if (listing.seller.toString() === req.user._id.toString()) {
        return res.status(400).json({
          message: "You cannot message yourself about your listing.",
        });
      }

      let conversation = await Conversation.findOne({
        listing: listingId,
        buyer: req.user._id,
        seller: listing.seller,
      });

      if (!conversation) {
        conversation = await Conversation.create({
          listing: listingId,
          buyer: req.user._id,
          seller: listing.seller,
        });
      }

      const populatedConversation = await Conversation.findById(conversation._id)
        .populate("buyer", PARTICIPANT_FIELDS)
        .populate("seller", PARTICIPANT_FIELDS)
        .populate("listing", "title price image status");

      return res.status(200).json({
        conversation: populatedConversation,
      });
    }

    // Flow B: Starting direct conversation from user search
    if (String(recipientId) === String(req.user._id)) {
      return res.status(400).json({
        message: "You cannot message yourself.",
      });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // Respect the recipient's privacy setting for direct messages.
    if (recipient.settings?.privacy?.allowDirectMessages === false) {
      return res.status(403).json({
        message: "This student is not accepting direct messages right now.",
      });
    }

    let conversation = await Conversation.findOne({
      listing: null,
      $or: [
        { buyer: req.user._id, seller: recipientId },
        { buyer: recipientId, seller: req.user._id },
      ],
    });

    if (!conversation) {
      conversation = await Conversation.create({
        listing: null,
        buyer: req.user._id,
        seller: recipientId,
      });
    }

    const populatedConversation = await Conversation.findById(conversation._id)
      .populate("buyer", PARTICIPANT_FIELDS)
      .populate("seller", PARTICIPANT_FIELDS)
      .populate("listing", "title price image status");

    return res.status(200).json({
      conversation: populatedConversation,
    });
  } catch (error) {
    console.error("Get/Create Conversation Error:", error.message);

    res.status(500).json({
      message: "Server error while creating conversation.",
    });
  }
};

const getMyConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      $or: [
        { buyer: req.user._id },
        { seller: req.user._id },
      ],
    })
      .populate("buyer", PARTICIPANT_FIELDS)
      .populate("seller", PARTICIPANT_FIELDS)
      .populate("listing", "title price image status")
      .sort({ updatedAt: -1 });

    res.status(200).json({
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    console.error("Get Conversations Error:", error.message);

    res.status(500).json({
      message: "Server error while fetching conversations.",
    });
  }
};

module.exports = {
  getOrCreateConversation,
  getMyConversations,
};