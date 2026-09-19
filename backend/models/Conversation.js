const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },

    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    lastMessage: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index(
  { listing: 1, buyer: 1, seller: 1 },
  { unique: true }
);

const Conversation = mongoose.model("Conversation", conversationSchema);

module.exports = Conversation;