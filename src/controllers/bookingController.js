// import mongoose from "mongoose";
// import Booking from "../models/Booking.js";
// import Listing from "../models/Listing.js";
// import {
//   assertNoConflict,
//   calculatePricing,
// } from "../../services/bookingService.js";
// import {
//   createRentalPaymentIntent,
//   createDepositPaymentIntent,
//   capturePaymentIntent,
//   cancelPaymentIntent,
// } from "../../services/stripeService.js";
// import {
//   notify,
// } from "../../services/notificationService.js";

// const skipStripe = () => process.env.SKIP_STRIPE === "true";

// export async function previewBooking(
//   req,
//   res
// ) {
//   const {
//     listingId,
//     startDate,
//     endDate,
//     insuranceAmountCents = 0,
//   } = req.body;

//   const listing = await Listing.findOne({
//     _id: listingId,
//     isActive: true,
//   });

//   if (!listing) {
//     return res.status(404).json({
//       error: "Listing not found",
//     });
//   }

//   try {
//     await assertNoConflict({
//       listingId,
//       startDate,
//       endDate,
//       bufferDays: listing.bufferDays,
//     });
//   } catch (error) {
//     return res.status(
//       error.status || 500
//     ).json({
//       error: error.message,
//     });
//   }

//   const pricing = calculatePricing({
//     dailyRateCents: listing.dailyRateCents,
//     startDate,
//     endDate,
//     securityDepositCents:
//       listing.securityDepositCents,
//     insuranceAmountCents,
//     weeklyDiscountPercent:
//       listing.weeklyDiscountPercent,
//     monthlyDiscountPercent:
//       listing.monthlyDiscountPercent,
//     platformFeePercent: Number(
//       process.env.PLATFORM_FEE_PERCENT || 10
//     ),
//   });

//   res.json({
//     available: true,
//     pricing,
//   });
// }

// export async function createBooking(
//   req,
//   res
// ) {
//   const {
//     listingId,
//     startDate,
//     endDate,
//     insuranceAmountCents = 0,
//   } = req.body;

//   const session =
//     await mongoose.startSession();

//   try {
//     let booking;
//     let clientSecret;
//     let depositClientSecret;

//     await session.withTransaction(
//       async () => {
//         const listing =
//           await Listing.findOne({
//             _id: listingId,
//             isActive: true,
//           }).session(session);

//         if (!listing) {
//           throw Object.assign(
//             new Error(
//               "Listing not found"
//             ),
//             {
//               status: 404,
//             }
//           );
//         }

//         await assertNoConflict({
//           listingId,
//           startDate,
//           endDate,
//           bufferDays: listing.bufferDays,
//           session,
//         });

//         const pricing =
//           calculatePricing({
//             dailyRateCents:
//               listing.dailyRateCents,
//             startDate,
//             endDate,
//             securityDepositCents:
//               listing.securityDepositCents,
//             insuranceAmountCents,
//             weeklyDiscountPercent:
//               listing.weeklyDiscountPercent,
//             monthlyDiscountPercent:
//               listing.monthlyDiscountPercent,
//             platformFeePercent: Number(
//               process.env
//                 .PLATFORM_FEE_PERCENT || 10
//             ),
//           });

//         const rentalIntent =
//           await createRentalPaymentIntent({
//             amountCents:
//               pricing.chargeNowCents,
//             customerEmail: req.user.email,
//             bookingId: "pending",
//           });

//         const depositIntent =
//           await createDepositPaymentIntent({
//             amountCents:
//               pricing.securityDepositCents,
//             customerEmail: req.user.email,
//             bookingId: "pending",
//           });

//         const created =
//           await Booking.create(
//             [
//               {
//                 listing: listing._id,
//                 renter: req.user.id,
//                 owner: listing.owner,
//                 startDate: new Date(
//                   startDate
//                 ),
//                 endDate: new Date(endDate),
//                 nights: pricing.nights,
//                 rentalAmountCents:
//                   pricing.rentalSubtotalCents,
//                 depositAmountCents:
//                   pricing.securityDepositCents,
//                 insuranceAmountCents:
//                   pricing.insuranceAmountCents,
//                 platformFeeCents:
//                   pricing.platformFeeCents,
//                 ownerPayoutCents:
//                   pricing.ownerPayoutCents,
//                 status: "PENDING",
//                 stripePaymentIntentId:
//                   rentalIntent.id,
//                 depositPaymentIntentId:
//                   depositIntent?.id || null,
//               },
//             ],
//             {
//               session,
//             }
//           );

//         booking = created[0];
//         clientSecret =
//           rentalIntent.client_secret;
//         depositClientSecret =
//           depositIntent?.client_secret ||
//           null;
//       }
//     );

//     await notify({
//       userId: booking.owner,
//       type: "BOOKING_REQUEST",
//       title: "New rental request",
//       body: `A renter requested this item from ${startDate} to ${endDate}.`,
//     });

//     res.status(201).json({
//       booking,
//       clientSecret,
//       depositClientSecret,
//     });
//   } catch (error) {
//     res.status(error.status || 500).json({
//       error:
//         error.message ||
//         "Could not create booking",
//     });
//   } finally {
//     await session.endSession();
//   }
// }

// export async function respondToBooking(
//   req,
//   res
// ) {
//   const {
//     action,
//   } = req.body;

//   const booking = await Booking.findById(
//     req.params.id
//   ).populate("listing");

//   if (!booking) {
//     return res.status(404).json({
//       error: "Booking not found",
//     });
//   }

//   if (
//     booking.owner.toString() !== req.user.id
//   ) {
//     return res.status(403).json({
//       error: "Only the owner can respond",
//     });
//   }

//   if (action === "ACCEPT") {
//     booking.status = "ACTIVE";
//     await booking.save();

//     return res.json({
//       message: "Booking accepted",
//     });
//   }

//   if (action === "DECLINE") {
//     try {
//       if (!skipStripe()) {
//         if (booking.stripePaymentIntentId) {
//           await cancelPaymentIntent(
//             booking.stripePaymentIntentId
//           );
//         }

//         if (booking.depositPaymentIntentId) {
//           await cancelPaymentIntent(
//             booking.depositPaymentIntentId
//           );
//         }
//       }
//     } catch (error) {
//       return res.status(502).json({
//         error: `Stripe error: ${error.message}`,
//       });
//     }

//     booking.status = "DECLINED";
//     await booking.save();

//     return res.json({
//       message: "Booking declined",
//     });
//   }

//   return res.status(400).json({
//     error: "Invalid action",
//   });
// }

// export async function markReturned(
//   req,
//   res
// ) {
//   const booking = await Booking.findOne({
//     _id: req.params.id,
//     owner: req.user.id,
//   });

//   if (!booking) {
//     return res.status(404).json({
//       error: "Booking not found",
//     });
//   }

//   if (
//     !["CONFIRMED", "ACTIVE"].includes(
//       booking.status
//     )
//   ) {
//     return res.status(400).json({
//       error: `Booking must be confirmed or active (current status: ${booking.status})`,
//     });
//   }

//   try {
//     if (!skipStripe()) {
//       if (booking.stripePaymentIntentId) {
//         await capturePaymentIntent(
//           booking.stripePaymentIntentId
//         );
//       }

//       if (booking.depositPaymentIntentId) {
//         await cancelPaymentIntent(
//           booking.depositPaymentIntentId
//         );
//       }
//     }
//   } catch (error) {
//     return res.status(502).json({
//       error: `Stripe error: ${error.message}`,
//     });
//   }

//   booking.status = "COMPLETED";
//   await booking.save();

//   res.json({
//     message:
//       "Item returned; rental captured and deposit released",
//   });
// }


// import mongoose from "mongoose";
// import Booking from "../models/Booking.js";
// import Listing from "../models/Listing.js";
// import {
//   assertNoConflict,
//   calculatePricing,
// } from "../../services/bookingService.js";
// import {
//   createRentalPaymentIntent,
//   createDepositPaymentIntent,
//   capturePaymentIntent,
//   cancelPaymentIntent,
// } from "../../services/stripeService.js";
// import { notify } from "../../services/notificationService.js";

// const skipStripe = () => process.env.SKIP_STRIPE === "true";

// const pricingFor = (listing, startDate, endDate, insuranceAmountCents = 0) =>
//   calculatePricing({
//     dailyRateCents: listing.dailyRateCents,
//     startDate,
//     endDate,
//     securityDepositCents: listing.securityDepositCents,
//     insuranceAmountCents,
//     weeklyDiscountPercent: listing.weeklyDiscountPercent,
//     monthlyDiscountPercent: listing.monthlyDiscountPercent,
//     platformFeePercent: Number(process.env.PLATFORM_FEE_PERCENT || 10),
//   });

// export async function previewBooking(req, res) {
//   const { listingId, startDate, endDate, insuranceAmountCents = 0 } = req.body;

//   const listing = await Listing.findOne({ _id: listingId, isActive: true });

//   if (!listing) {
//     return res.status(404).json({ error: "Listing not found" });
//   }

//   try {
//     await assertNoConflict({
//       listingId,
//       startDate,
//       endDate,
//       bufferDays: listing.bufferDays,
//     });
//   } catch (error) {
//     return res.status(error.status || 500).json({ error: error.message });
//   }

//   const pricing = pricingFor(listing, startDate, endDate, insuranceAmountCents);

//   res.json({ available: true, pricing });
// }

// export async function createBooking(req, res) {
//   const {
//     listingId,
//     startDate,
//     endDate,
//     insuranceAmountCents = 0,
//     paymentMethod = "COD",
//   } = req.body;

//   if (!["COD", "PAY_NOW", "STRIPE"].includes(paymentMethod)) {
//     return res.status(400).json({ error: "Invalid payment method" });
//   }

//   const useStripe = paymentMethod === "STRIPE";
//   const session = await mongoose.startSession();

//   try {
//     let booking;
//     let clientSecret = null;
//     let depositClientSecret = null;
//     let listingTitle = "";

//     await session.withTransaction(async () => {
//       const listing = await Listing.findOne({
//         _id: listingId,
//         isActive: true,
//       }).session(session);

//       if (!listing) {
//         throw Object.assign(new Error("Listing not found"), { status: 404 });
//       }

//       if (listing.owner.toString() === req.user.id) {
//         throw Object.assign(new Error("You cannot book your own listing"), {
//           status: 400,
//         });
//       }

//       listingTitle = listing.title;

//       await assertNoConflict({
//         listingId,
//         startDate,
//         endDate,
//         bufferDays: listing.bufferDays,
//         session,
//       });

//       const pricing = pricingFor(
//         listing,
//         startDate,
//         endDate,
//         insuranceAmountCents
//       );

//       let rentalIntent = null;
//       let depositIntent = null;

//       if (useStripe) {
//         rentalIntent = await createRentalPaymentIntent({
//           amountCents: pricing.chargeNowCents,
//           customerEmail: req.user.email,
//           bookingId: "pending",
//         });

//         depositIntent = await createDepositPaymentIntent({
//           amountCents: pricing.securityDepositCents,
//           customerEmail: req.user.email,
//           bookingId: "pending",
//         });
//       }

//       const created = await Booking.create(
//         [
//           {
//             listing: listing._id,
//             renter: req.user.id,
//             owner: listing.owner,
//             startDate: new Date(startDate),
//             endDate: new Date(endDate),
//             nights: pricing.nights,
//             rentalAmountCents: pricing.rentalSubtotalCents,
//             depositAmountCents: pricing.securityDepositCents,
//             insuranceAmountCents: pricing.insuranceAmountCents,
//             platformFeeCents: pricing.platformFeeCents,
//             ownerPayoutCents: pricing.ownerPayoutCents,
//             status: "PENDING",
//             paymentMethod,
//             paymentStatus: paymentMethod === "PAY_NOW" ? "PAID" : "UNPAID",
//             stripePaymentIntentId: rentalIntent?.id || null,
//             depositPaymentIntentId: depositIntent?.id || null,
//           },
//         ],
//         { session }
//       );

//       booking = created[0];
//       clientSecret = rentalIntent?.client_secret || null;
//       depositClientSecret = depositIntent?.client_secret || null;
//     });

//     await notify({
//       userId: booking.owner,
//       type: "BOOKING_REQUEST",
//       title: "New rental request",
//       body: `Someone requested "${listingTitle}" from ${startDate} to ${endDate}.`,
//     });

//     await notify({
//       userId: booking.renter,
//       type: "BOOKING_SENT",
//       title: "Booking request sent",
//       body: `Your request for "${listingTitle}" (${startDate} to ${endDate}) is waiting for the owner's approval.`,
//     });

//     res.status(201).json({ booking, clientSecret, depositClientSecret });
//   } catch (error) {
//     res.status(error.status || 500).json({
//       error: error.message || "Could not create booking",
//     });
//   } finally {
//     await session.endSession();
//   }
// }

// export async function getMyBookings(req, res) {
//   const listingFields = "title photos city category dailyRateCents";

//   const [asRenter, asOwner] = await Promise.all([
//     Booking.find({ renter: req.user.id })
//       .populate("listing", listingFields)
//       .populate("owner", "fullName phone")
//       .sort({ createdAt: -1 }),
//     Booking.find({ owner: req.user.id })
//       .populate("listing", listingFields)
//       .populate("renter", "fullName phone")
//       .sort({ createdAt: -1 }),
//   ]);

//   res.json({ asRenter, asOwner });
// }

// export async function respondToBooking(req, res) {
//   const { action } = req.body;

//   const booking = await Booking.findById(req.params.id).populate("listing");

//   if (!booking) {
//     return res.status(404).json({ error: "Booking not found" });
//   }

//   if (booking.owner.toString() !== req.user.id) {
//     return res.status(403).json({ error: "Only the owner can respond" });
//   }

//   if (booking.status !== "PENDING") {
//     return res.status(400).json({ error: "This request was already handled" });
//   }

//   if (action === "ACCEPT") {
//     booking.status = "ACTIVE";
//     await booking.save();

//     await notify({
//       userId: booking.renter,
//       type: "BOOKING_ACCEPTED",
//       title: "Booking approved",
//       body: `Your booking for "${booking.listing.title}" was approved.`,
//     });

//     return res.json({ message: "Booking accepted" });
//   }

//   if (action === "DECLINE") {
//     try {
//       if (!skipStripe()) {
//         if (booking.stripePaymentIntentId) {
//           await cancelPaymentIntent(booking.stripePaymentIntentId);
//         }
//         if (booking.depositPaymentIntentId) {
//           await cancelPaymentIntent(booking.depositPaymentIntentId);
//         }
//       }
//     } catch (error) {
//       return res.status(502).json({ error: `Stripe error: ${error.message}` });
//     }

//     booking.status = "DECLINED";
//     await booking.save();

//     await notify({
//       userId: booking.renter,
//       type: "BOOKING_DECLINED",
//       title: "Booking declined",
//       body: `Your booking for "${booking.listing.title}" was declined.`,
//     });

//     return res.json({ message: "Booking declined" });
//   }

//   return res.status(400).json({ error: "Invalid action" });
// }

// export async function markReturned(req, res) {
//   const booking = await Booking.findOne({
//     _id: req.params.id,
//     owner: req.user.id,
//   }).populate("listing");

//   if (!booking) {
//     return res.status(404).json({ error: "Booking not found" });
//   }

//   if (!["CONFIRMED", "ACTIVE"].includes(booking.status)) {
//     return res.status(400).json({
//       error: `Booking must be confirmed or active (current status: ${booking.status})`,
//     });
//   }

//   try {
//     if (!skipStripe()) {
//       if (booking.stripePaymentIntentId) {
//         await capturePaymentIntent(booking.stripePaymentIntentId);
//       }
//       if (booking.depositPaymentIntentId) {
//         await cancelPaymentIntent(booking.depositPaymentIntentId);
//       }
//     }
//   } catch (error) {
//     return res.status(502).json({ error: `Stripe error: ${error.message}` });
//   }

//   booking.status = "COMPLETED";
//   booking.paymentStatus = "PAID";
//   await booking.save();

//   await notify({
//     userId: booking.renter,
//     type: "ITEM_RETURNED",
//     title: "Return confirmed",
//     body: `"${booking.listing.title}" was marked as returned. Please leave a review.`,
//   });

//   res.json({
//     message: "Item returned; rental completed and deposit released",
//   });
// }


import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Listing from "../models/Listing.js";
import {
  assertNoConflict,
  calculatePricing,
} from "../services/bookingService.js";
import {
  createRentalPaymentIntent,
  createDepositPaymentIntent,
  capturePaymentIntent,
  cancelPaymentIntent,
} from "../services/stripeService.js";
import { notify } from "../services/notificationService.js";

const skipStripe = () => process.env.SKIP_STRIPE === "true";

const pricingFor = (listing, startDate, endDate, insuranceAmountCents = 0) =>
  calculatePricing({
    dailyRateCents: listing.dailyRateCents,
    startDate,
    endDate,
    securityDepositCents: listing.securityDepositCents,
    insuranceAmountCents,
    weeklyDiscountPercent: listing.weeklyDiscountPercent,
    monthlyDiscountPercent: listing.monthlyDiscountPercent,
    platformFeePercent: Number(process.env.PLATFORM_FEE_PERCENT || 10),
  });

export async function previewBooking(req, res) {
  const { listingId, startDate, endDate, insuranceAmountCents = 0 } = req.body;

  const listing = await Listing.findOne({ _id: listingId, isActive: true });

  if (!listing) {
    return res.status(404).json({ error: "Listing not found" });
  }

  try {
    await assertNoConflict({
      listingId,
      startDate,
      endDate,
      bufferDays: listing.bufferDays,
    });
  } catch (error) {
    return res.status(error.status || 500).json({ error: error.message });
  }

  const pricing = pricingFor(listing, startDate, endDate, insuranceAmountCents);

  res.json({ available: true, pricing });
}

export async function createBooking(req, res) {
  const {
    listingId,
    startDate,
    endDate,
    insuranceAmountCents = 0,
    paymentMethod = "COD",
  } = req.body;

  if (!["COD", "PAY_NOW", "STRIPE"].includes(paymentMethod)) {
    return res.status(400).json({ error: "Invalid payment method" });
  }

  const useStripe = paymentMethod === "STRIPE";
  const session = await mongoose.startSession();

  try {
    let booking;
    let clientSecret = null;
    let depositClientSecret = null;
    let listingTitle = "";

    await session.withTransaction(async () => {
      const listing = await Listing.findOne({
        _id: listingId,
        isActive: true,
      }).session(session);

      if (!listing) {
        throw Object.assign(new Error("Listing not found"), { status: 404 });
      }

      if (listing.owner.toString() === req.user.id) {
        throw Object.assign(new Error("You cannot book your own listing"), {
          status: 400,
        });
      }

      listingTitle = listing.title;

      await assertNoConflict({
        listingId,
        startDate,
        endDate,
        bufferDays: listing.bufferDays,
        session,
      });

      const pricing = pricingFor(
        listing,
        startDate,
        endDate,
        insuranceAmountCents
      );

      let rentalIntent = null;
      let depositIntent = null;

      if (useStripe) {
        rentalIntent = await createRentalPaymentIntent({
          amountCents: pricing.chargeNowCents,
          customerEmail: req.user.email,
          bookingId: "pending",
        });

        depositIntent = await createDepositPaymentIntent({
          amountCents: pricing.securityDepositCents,
          customerEmail: req.user.email,
          bookingId: "pending",
        });
      }

      const created = await Booking.create(
        [
          {
            listing: listing._id,
            renter: req.user.id,
            owner: listing.owner,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            nights: pricing.nights,
            rentalAmountCents: pricing.rentalSubtotalCents,
            depositAmountCents: pricing.securityDepositCents,
            insuranceAmountCents: pricing.insuranceAmountCents,
            platformFeeCents: pricing.platformFeeCents,
            ownerPayoutCents: pricing.ownerPayoutCents,
            status: "PENDING",
            paymentMethod,
            paymentStatus: paymentMethod === "PAY_NOW" ? "PAID" : "UNPAID",
            stripePaymentIntentId: rentalIntent?.id || null,
            depositPaymentIntentId: depositIntent?.id || null,
          },
        ],
        { session }
      );

      booking = created[0];
      clientSecret = rentalIntent?.client_secret || null;
      depositClientSecret = depositIntent?.client_secret || null;
    });

    await notify({
      userId: booking.owner,
      type: "BOOKING_REQUEST",
      title: "New rental request",
      body: `Someone requested "${listingTitle}" from ${startDate} to ${endDate}.`,
    });

    await notify({
      userId: booking.renter,
      type: "BOOKING_SENT",
      title: "Booking request sent",
      body: `Your request for "${listingTitle}" (${startDate} to ${endDate}) is waiting for the owner's approval.`,
    });

    res.status(201).json({ booking, clientSecret, depositClientSecret });
  } catch (error) {
    res.status(error.status || 500).json({
      error: error.message || "Could not create booking",
    });
  } finally {
    await session.endSession();
  }
}

export async function getMyBookings(req, res) {
  const listingFields = "title photos city category dailyRateCents";

  const [asRenter, asOwner] = await Promise.all([
    Booking.find({ renter: req.user.id })
      .populate("listing", listingFields)
      .populate("owner", "fullName phone")
      .sort({ createdAt: -1 }),
    Booking.find({ owner: req.user.id })
      .populate("listing", listingFields)
      .populate("renter", "fullName phone")
      .sort({ createdAt: -1 }),
  ]);

  res.json({ asRenter, asOwner });
}

export async function respondToBooking(req, res) {
  const { action } = req.body;

  const booking = await Booking.findById(req.params.id).populate("listing");

  if (!booking) {
    return res.status(404).json({ error: "Booking not found" });
  }

  if (booking.owner.toString() !== req.user.id) {
    return res.status(403).json({ error: "Only the owner can respond" });
  }

  if (booking.status !== "PENDING") {
    return res.status(400).json({ error: "This request was already handled" });
  }

  if (action === "ACCEPT") {
    booking.status = "ACTIVE";
    await booking.save();

    await notify({
      userId: booking.renter,
      type: "BOOKING_ACCEPTED",
      title: "Booking approved",
      body: `Your booking for "${booking.listing.title}" was approved.`,
    });

    return res.json({ message: "Booking accepted" });
  }

  if (action === "DECLINE") {
    try {
      if (!skipStripe()) {
        if (booking.stripePaymentIntentId) {
          await cancelPaymentIntent(booking.stripePaymentIntentId);
        }
        if (booking.depositPaymentIntentId) {
          await cancelPaymentIntent(booking.depositPaymentIntentId);
        }
      }
    } catch (error) {
      return res.status(502).json({ error: `Stripe error: ${error.message}` });
    }

    booking.status = "DECLINED";
    await booking.save();

    await notify({
      userId: booking.renter,
      type: "BOOKING_DECLINED",
      title: "Booking declined",
      body: `Your booking for "${booking.listing.title}" was declined.`,
    });

    return res.json({ message: "Booking declined" });
  }

  return res.status(400).json({ error: "Invalid action" });
}

export async function markReturned(req, res) {
  const booking = await Booking.findOne({
    _id: req.params.id,
    owner: req.user.id,
  }).populate("listing");

  if (!booking) {
    return res.status(404).json({ error: "Booking not found" });
  }

  if (!["CONFIRMED", "ACTIVE"].includes(booking.status)) {
    return res.status(400).json({
      error: `Booking must be confirmed or active (current status: ${booking.status})`,
    });
  }

  try {
    if (!skipStripe()) {
      if (booking.stripePaymentIntentId) {
        await capturePaymentIntent(booking.stripePaymentIntentId);
      }
      if (booking.depositPaymentIntentId) {
        await cancelPaymentIntent(booking.depositPaymentIntentId);
      }
    }
  } catch (error) {
    return res.status(502).json({ error: `Stripe error: ${error.message}` });
  }

  booking.status = "COMPLETED";
  booking.paymentStatus = "PAID";
  await booking.save();

  await notify({
    userId: booking.renter,
    type: "ITEM_RETURNED",
    title: "Return confirmed",
    body: `"${booking.listing.title}" was marked as returned. Please leave a review.`,
  });

  res.json({
    message: "Item returned; rental completed and deposit released",
  });
}