import mongoose from "mongoose";

const disputeSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    openedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    evidence: [String],
    status: {
      type: String,
      enum: [
        "OPEN",
        "UNDER_REVIEW",
        "RESOLVED",
        "REJECTED",
      ],
      default: "OPEN",
    },
    adminDecision: String,
    resolvedAt: Date,
  },
  {
    timestamps: true,
  }
);

export default mongoose.model(
  "Dispute",
  disputeSchema
);