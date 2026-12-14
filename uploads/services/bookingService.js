import Booking from "../models/Booking.js";
import AvailabilityBlock from "../models/AvailabilityBlock.js";

const ACTIVE_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "ACTIVE",
  "RETURN_PENDING",
];

export async function assertNoConflict({
  listingId,
  startDate,
  endDate,
  bufferDays = 0,
  session = null,
}) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    throw Object.assign(
      new Error("Invalid dates"),
      {
        status: 400,
      }
    );
  }

  if (end <= start) {
    throw Object.assign(
      new Error(
        "End date must be after start date"
      ),
      {
        status: 400,
      }
    );
  }

  const bookingConflict = await Booking.findOne(
    {
      listing: listingId,
      status: {
        $in: ACTIVE_STATUSES,
      },
      startDate: {
        $lt: end,
      },
      endDate: {
        $gt: start,
      },
    },
    null,
    {
      session,
    }
  );

  if (bookingConflict) {
    throw Object.assign(
      new Error(
        "These dates are already booked"
      ),
      {
        status: 409,
      }
    );
  }

  if (bufferDays > 0) {
    const bufferedStart = new Date(start);
    bufferedStart.setDate(
      bufferedStart.getDate() - bufferDays
    );

    const bufferedEnd = new Date(end);
    bufferedEnd.setDate(
      bufferedEnd.getDate() + bufferDays
    );

    const bufferConflict = await Booking.findOne(
      {
        listing: listingId,
        status: {
          $in: ACTIVE_STATUSES,
        },
        startDate: {
          $lt: bufferedEnd,
        },
        endDate: {
          $gt: bufferedStart,
        },
      },
      null,
      {
        session,
      }
    );

    if (bufferConflict) {
      throw Object.assign(
        new Error(
          `A ${bufferDays}-day buffer is required between rentals`
        ),
        {
          status: 409,
        }
      );
    }
  }

  const blocked = await AvailabilityBlock.findOne(
    {
      listing: listingId,
      startDate: {
        $lt: end,
      },
      endDate: {
        $gt: start,
      },
    },
    null,
    {
      session,
    }
  );

  if (blocked) {
    throw Object.assign(
      new Error(
        "The owner has blocked these dates"
      ),
      {
        status: 409,
      }
    );
  }
}

export function calculatePricing({
  dailyRateCents,
  startDate,
  endDate,
  securityDepositCents = 0,
  insuranceAmountCents = 0,
  weeklyDiscountPercent = 0,
  monthlyDiscountPercent = 0,
  platformFeePercent = 10,
}) {
  const start = new Date(startDate);
  const end = new Date(endDate);

  const nights = Math.round(
    (end - start) / (1000 * 60 * 60 * 24)
  );

  if (nights <= 0) {
    throw Object.assign(
      new Error(
        "End date must be after start date"
      ),
      {
        status: 400,
      }
    );
  }

  const grossRentalCents =
    dailyRateCents * nights;

  let discountPercent = 0;

  if (nights >= 30) {
    discountPercent = monthlyDiscountPercent;
  } else if (nights >= 7) {
    discountPercent = weeklyDiscountPercent;
  }

  const discountCents = Math.round(
    (grossRentalCents * discountPercent) / 100
  );

  const rentalSubtotalCents =
    grossRentalCents - discountCents;

  const platformFeeCents = Math.round(
    (rentalSubtotalCents * platformFeePercent) /
      100
  );

  const ownerPayoutCents =
    rentalSubtotalCents - platformFeeCents;

  const chargeNowCents =
    rentalSubtotalCents + insuranceAmountCents;

  return {
    nights,
    grossRentalCents,
    discountPercent,
    discountCents,
    rentalSubtotalCents,
    insuranceAmountCents,
    platformFeeCents,
    ownerPayoutCents,
    chargeNowCents,
    securityDepositCents,
  };
}