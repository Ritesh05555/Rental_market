import mongoose from "mongoose";

const availabilityBlockSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    reason: String,
  },
  {
    timestamps: true,
  }
);

export default mongoose.model(
  "AvailabilityBlock",
  availabilityBlockSchema
);