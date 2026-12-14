import mongoose from "mongoose";

const listingSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
        "electronics",
        "tools",
        "sports",
        "events",
        "other",
      ],
    },
    dailyRateCents: {
      type: Number,
      required: true,
      min: 1,
    },
    securityDepositCents: {
      type: Number,
      default: 0,
      min: 0,
    },
    weeklyDiscountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    monthlyDiscountPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    bufferDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    requiresIdentityVerification: {
      type: Boolean,
      default: false,
    },
    photos: [String],
    city: String,
    country: String,
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

listingSchema.index({
  category: 1,
  city: 1,
  dailyRateCents: 1,
});

export default mongoose.model(
  "Listing",
  listingSchema
);