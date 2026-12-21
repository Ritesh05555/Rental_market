import Booking from "../models/Booking.js";
import Listing from "../models/Listing.js";
import AvailabilityBlock from "../models/AvailabilityBlock.js";

import {
  uploadFiles,
  deleteImage,
} from "../services/uploadService.js";


// 1. CREATE LISTING WITH CLOUDINARY PHOTOS
export async function createListing(req, res) {
  try {
    if (!req.body || typeof req.body !== "object") {
      return res.status(400).json({
        error:
          "Listing body is missing. Send listing fields as multipart/form-data or application/json.",
      });
    }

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
      city,
      country,
    } = req.body;

    // Upload images to Cloudinary
    const photos = await uploadFiles(
      req.files,
      "listings"
    );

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

  } catch (error) {
    res.status(500).json({
      error: error.message || "Could not create listing",
    });
  }
}


// 2. ADD PHOTOS TO EXISTING LISTING
export async function addListingPhotos(req, res) {
  try {
    const listing = await Listing.findById(
      req.params.id
    );

    if (!listing) {
      return res.status(404).json({
        error: "Listing not found",
      });
    }

    // Check listing ownership
    if (listing.owner.toString() !== req.user.id) {
      return res.status(403).json({
        error: "Not your listing",
      });
    }

    // Upload new photos
    const photos = await uploadFiles(
      req.files,
      "listings"
    );

    listing.photos.push(...photos);

    await listing.save();

    res.json(listing);

  } catch (error) {
    res.status(500).json({
      error: error.message || "Could not add photos",
    });
  }
}


// 3. REMOVE LISTING PHOTO
export async function removeListingPhoto(req, res) {
  try {
    const { publicId } = req.body;

    const listing = await Listing.findById(
      req.params.id
    );

    if (!listing) {
      return res.status(404).json({
        error: "Listing not found",
      });
    }

    // Check listing ownership
    if (listing.owner.toString() !== req.user.id) {
      return res.status(403).json({
        error: "Not your listing",
      });
    }

    // Check whether the photo belongs to this listing
    const photoExists = listing.photos.some(
      (photo) => photo.publicId === publicId
    );

    if (!photoExists) {
      return res.status(404).json({
        error: "Photo not found in this listing",
      });
    }

    // Delete image from Cloudinary
    await deleteImage(publicId);

    // Remove image from MongoDB
    listing.photos = listing.photos.filter(
      (photo) => photo.publicId !== publicId
    );

    await listing.save();

    res.json({
      message: "Photo removed successfully",
      listing,
    });

  } catch (error) {
    res.status(500).json({
      error: error.message || "Could not remove photo",
    });
  }
}


// 4. SEARCH LISTINGS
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


// 6. BLOCK LISTING DATES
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

  const block = await AvailabilityBlock.create({
    listing: listingId,
    startDate,
    endDate,
    reason,
  });

  res.status(201).json(block);
}


// 7. GET OWNER EARNINGS
export async function getOwnerEarnings(req, res) {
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

  const platformFeesCents =
    bookings.reduce(
      (total, booking) =>
        total + booking.platformFeeCents,
      0
    );

  const netPayoutCents =
    bookings.reduce(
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

export async function getListing(req, res) {
  const listing = await Listing.findById(req.params.id).populate(
    "owner",
    "fullName phone"
  );

  if (!listing) {
    return res.status(404).json({ error: "Listing not found" });
  }

  const [bookings, blocks] = await Promise.all([
    Booking.find({
      listing: listing._id,
      status: { $in: ["PENDING", "CONFIRMED", "ACTIVE", "RETURN_PENDING"] },
      endDate: { $gte: new Date() },
    }).select("startDate endDate"),
    AvailabilityBlock.find({
      listing: listing._id,
      endDate: { $gte: new Date() },
    }).select("startDate endDate"),
  ]);

  const bookedDates = new Set();

  const addRange = (start, end, buffer = 0) => {
    const cursor = new Date(start);
    cursor.setUTCDate(cursor.getUTCDate() - buffer);
    const last = new Date(end);
    last.setUTCDate(last.getUTCDate() + buffer);

    while (cursor < last) {
      bookedDates.add(cursor.toISOString().slice(0, 10));
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  };

  bookings.forEach((b) => addRange(b.startDate, b.endDate, listing.bufferDays));
  blocks.forEach((b) => addRange(b.startDate, b.endDate));

  res.json({
    ...listing.toObject(),
    bookedDates: [...bookedDates],
  });
}