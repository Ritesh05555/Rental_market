import Booking from "../models/Booking.js";
import Listing from "../models/Listing.js";
import AvailabilityBlock from "../models/AvailabilityBlock.js";

export async function createListing(req, res) {
  const {
    title,
    description,
    category,
    dailyRateCents,
    securityDepositCents = 0,
    weeklyDiscountPercent = 0,
    monthlyDiscountPercent = 0,
    bufferDays = 0,
    requiresIdentityVerification = false,
    photos = [],
    city,
    country,
  } = req.body;

  const listing = await Listing.create({
    owner: req.user.id,
    title,
    description,
    category,
    dailyRateCents,
    securityDepositCents,
    weeklyDiscountPercent,
    monthlyDiscountPercent,
    bufferDays,
    requiresIdentityVerification,
    photos,
    city,
    country,
  });

  res.status(201).json(listing);
}

export async function searchListings(req, res) {
  const {
    category,
    city,
    minPrice,
    maxPrice,
    q,
  } = req.query;

  const filter = {
    isActive: true,
  };

  if (category) {
    filter.category = category;
  }

  if (city) {
    filter.city = {
      $regex: city,
      $options: "i",
    };
  }

  if (minPrice || maxPrice) {
    filter.dailyRateCents = {};

    if (minPrice) {
      filter.dailyRateCents.$gte =
        Number(minPrice);
    }

    if (maxPrice) {
      filter.dailyRateCents.$lte =
        Number(maxPrice);
    }
  }

  if (q) {
    filter.$or = [
      {
        title: {
          $regex: q,
          $options: "i",
        },
      },
      {
        description: {
          $regex: q,
          $options: "i",
        },
      },
    ];
  }

  const listings = await Listing.find(filter)
    .populate("owner", "fullName")
    .sort({
      createdAt: -1,
    });

  res.json(listings);
}

export async function getListing(req, res) {
  const listing = await Listing.findById(
    req.params.id
  ).populate("owner", "fullName");

  if (!listing) {
    return res.status(404).json({
      error: "Listing not found",
    });
  }

  res.json(listing);
}

export async function blockDates(req, res) {
  const {
    listingId,
    startDate,
    endDate,
    reason,
  } = req.body;

  const listing = await Listing.findById(
    listingId
  );

  if (!listing) {
    return res.status(404).json({
      error: "Listing not found",
    });
  }

  if (
    listing.owner.toString() !== req.user.id
  ) {
    return res.status(403).json({
      error: "Not your listing",
    });
  }

  const block =
    await AvailabilityBlock.create({
      listing: listingId,
      startDate,
      endDate,
      reason,
    });

  res.status(201).json(block);
}

export async function getOwnerEarnings(
  req,
  res
) {
  const bookings = await Booking.find({
    owner: req.user.id,
    status: "COMPLETED",
  });

  const grossRentalIncomeCents =
    bookings.reduce(
      (total, booking) =>
        total + booking.rentalAmountCents,
      0
    );

  const platformFeesCents = bookings.reduce(
    (total, booking) =>
      total + booking.platformFeeCents,
    0
  );

  const netPayoutCents = bookings.reduce(
    (total, booking) =>
      total + booking.ownerPayoutCents,
    0
  );

  res.json({
    completedRentals: bookings.length,
    grossRentalIncomeCents,
    platformFeesCents,
    netPayoutCents,
  });
}