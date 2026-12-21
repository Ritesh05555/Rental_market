// import mongoose from "mongoose";

// const bookingSchema = new mongoose.Schema(
//   {
//     listing: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Listing",
//       required: true,
//       index: true,
//     },
//     renter: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     owner: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     startDate: {
//       type: Date,
//       required: true,
//     },
//     endDate: {
//       type: Date,
//       required: true,
//     },
//     nights: {
//       type: Number,
//       required: true,
//       min: 1,
//     },
//     rentalAmountCents: {
//       type: Number,
//       required: true,
//     },
//     depositAmountCents: {
//       type: Number,
//       default: 0,
//     },
//     insuranceAmountCents: {
//       type: Number,
//       default: 0,
//     },
//     platformFeeCents: {
//       type: Number,
//       default: 0,
//     },
//     ownerPayoutCents: {
//       type: Number,
//       default: 0,
//     },
//     status: {
//       type: String,
//       enum: [
//         "PENDING",
//         "CONFIRMED",
//         "ACTIVE",
//         "RETURN_PENDING",
//         "COMPLETED",
//         "DECLINED",
//         "CANCELLED",
//         "DISPUTED",
//       ],
//       default: "PENDING",
//     },
//     stripePaymentIntentId: String,
//     depositPaymentIntentId: String,
//   },
//   {
//     timestamps: true,
//   }
// );

// bookingSchema.index({
//   listing: 1,
//   startDate: 1,
//   endDate: 1,
//   status: 1,
// });

// export default mongoose.model(
//   "Booking",
//   bookingSchema
// );


import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
      index: true,
    },
    renter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    nights: {
      type: Number,
      required: true,
      min: 1,
    },
    rentalAmountCents: {
      type: Number,
      required: true,
    },
    depositAmountCents: {
      type: Number,
      default: 0,
    },
    insuranceAmountCents: {
      type: Number,
      default: 0,
    },
    platformFeeCents: {
      type: Number,
      default: 0,
    },
    ownerPayoutCents: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: [
        "PENDING",
        "CONFIRMED",
        "ACTIVE",
        "RETURN_PENDING",
        "COMPLETED",
        "DECLINED",
        "CANCELLED",
        "DISPUTED",
      ],
      default: "PENDING",
    },

    // Payment Method
    paymentMethod: {
      type: String,
      enum: ["COD", "PAY_NOW", "STRIPE"],
      default: "COD",
    },

    // Payment Status
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PAID"],
      default: "UNPAID",
    },

    stripePaymentIntentId: String,
    depositPaymentIntentId: String,
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({
  listing: 1,
  startDate: 1,
  endDate: 1,
  status: 1,
});

export default mongoose.model("Booking", bookingSchema);