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
import {
  notify,
} from "../services/notificationService.js";

const skipStripe = () => process.env.SKIP_STRIPE === "true";

export async function previewBooking(
  req,
  res
) {
  const {
    listingId,
    startDate,
    endDate,
    insuranceAmountCents = 0,
  } = req.body;

  const listing = await Listing.findOne({
    _id: listingId,
    isActive: true,
  });

  if (!listing) {
    return res.status(404).json({
      error: "Listing not found",
    });
  }

  try {
    await assertNoConflict({
      listingId,
      startDate,
      endDate,
      bufferDays: listing.bufferDays,
    });
  } catch (error) {
    return res.status(
      error.status || 500
    ).json({
      error: error.message,
    });
  }

  const pricing = calculatePricing({
    dailyRateCents: listing.dailyRateCents,
    startDate,
    endDate,
    securityDepositCents:
      listing.securityDepositCents,
    insuranceAmountCents,
    weeklyDiscountPercent:
      listing.weeklyDiscountPercent,
    monthlyDiscountPercent:
      listing.monthlyDiscountPercent,
    platformFeePercent: Number(
      process.env.PLATFORM_FEE_PERCENT || 10
    ),
  });

  res.json({
    available: true,
    pricing,
  });
}

export async function createBooking(
  req,
  res
) {
  const {
    listingId,
    startDate,
    endDate,
    insuranceAmountCents = 0,
  } = req.body;

  const session =
    await mongoose.startSession();

  try {
    let booking;
    let clientSecret;
    let depositClientSecret;

    await session.withTransaction(
      async () => {
        const listing =
          await Listing.findOne({
            _id: listingId,
            isActive: true,
          }).session(session);

        if (!listing) {
          throw Object.assign(
            new Error(
              "Listing not found"
            ),
            {
              status: 404,
            }
          );
        }

        await assertNoConflict({
          listingId,
          startDate,
          endDate,
          bufferDays: listing.bufferDays,
          session,
        });

        const pricing =
          calculatePricing({
            dailyRateCents:
              listing.dailyRateCents,
            startDate,
            endDate,
            securityDepositCents:
              listing.securityDepositCents,
            insuranceAmountCents,
            weeklyDiscountPercent:
              listing.weeklyDiscountPercent,
            monthlyDiscountPercent:
              listing.monthlyDiscountPercent,
            platformFeePercent: Number(
              process.env
                .PLATFORM_FEE_PERCENT || 10
            ),
          });

        const rentalIntent =
          await createRentalPaymentIntent({
            amountCents:
              pricing.chargeNowCents,
            customerEmail: req.user.email,
            bookingId: "pending",
          });

        const depositIntent =
          await createDepositPaymentIntent({
            amountCents:
              pricing.securityDepositCents,
            customerEmail: req.user.email,
            bookingId: "pending",
          });

        const created =
          await Booking.create(
            [
              {
                listing: listing._id,
                renter: req.user.id,
                owner: listing.owner,
                startDate: new Date(
                  startDate
                ),
                endDate: new Date(endDate),
                nights: pricing.nights,
                rentalAmountCents:
                  pricing.rentalSubtotalCents,
                depositAmountCents:
                  pricing.securityDepositCents,
                insuranceAmountCents:
                  pricing.insuranceAmountCents,
                platformFeeCents:
                  pricing.platformFeeCents,
                ownerPayoutCents:
                  pricing.ownerPayoutCents,
                status: "PENDING",
                stripePaymentIntentId:
                  rentalIntent.id,
                depositPaymentIntentId:
                  depositIntent?.id || null,
              },
            ],
            {
              session,
            }
          );

        booking = created[0];
        clientSecret =
          rentalIntent.client_secret;
        depositClientSecret =
          depositIntent?.client_secret ||
          null;
      }
    );

    await notify({
      userId: booking.owner,
      type: "BOOKING_REQUEST",
      title: "New rental request",
      body: `A renter requested this item from ${startDate} to ${endDate}.`,
    });

    res.status(201).json({
      booking,
      clientSecret,
      depositClientSecret,
    });
  } catch (error) {
    res.status(error.status || 500).json({
      error:
        error.message ||
        "Could not create booking",
    });
  } finally {
    await session.endSession();
  }
}

export async function respondToBooking(
  req,
  res
) {
  const {
    action,
  } = req.body;

  const booking = await Booking.findById(
    req.params.id
  ).populate("listing");

  if (!booking) {
    return res.status(404).json({
      error: "Booking not found",
    });
  }

  if (
    booking.owner.toString() !== req.user.id
  ) {
    return res.status(403).json({
      error: "Only the owner can respond",
    });
  }

  if (action === "ACCEPT") {
    booking.status = "ACTIVE";
    await booking.save();

    return res.json({
      message: "Booking accepted",
    });
  }

  if (action === "DECLINE") {
    try {
      if (!skipStripe()) {
        if (booking.stripePaymentIntentId) {
          await cancelPaymentIntent(
            booking.stripePaymentIntentId
          );
        }

        if (booking.depositPaymentIntentId) {
          await cancelPaymentIntent(
            booking.depositPaymentIntentId
          );
        }
      }
    } catch (error) {
      return res.status(502).json({
        error: `Stripe error: ${error.message}`,
      });
    }

    booking.status = "DECLINED";
    await booking.save();

    return res.json({
      message: "Booking declined",
    });
  }

  return res.status(400).json({
    error: "Invalid action",
  });
}

export async function markReturned(
  req,
  res
) {
  const booking = await Booking.findOne({
    _id: req.params.id,
    owner: req.user.id,
  });

  if (!booking) {
    return res.status(404).json({
      error: "Booking not found",
    });
  }

  if (
    !["CONFIRMED", "ACTIVE"].includes(
      booking.status
    )
  ) {
    return res.status(400).json({
      error: `Booking must be confirmed or active (current status: ${booking.status})`,
    });
  }

  try {
    if (!skipStripe()) {
      if (booking.stripePaymentIntentId) {
        await capturePaymentIntent(
          booking.stripePaymentIntentId
        );
      }

      if (booking.depositPaymentIntentId) {
        await cancelPaymentIntent(
          booking.depositPaymentIntentId
        );
      }
    }
  } catch (error) {
    return res.status(502).json({
      error: `Stripe error: ${error.message}`,
    });
  }

  booking.status = "COMPLETED";
  await booking.save();

  res.json({
    message:
      "Item returned; rental captured and deposit released",
  });
}