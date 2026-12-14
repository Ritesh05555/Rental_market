import Booking from "../models/Booking.js";
import Review from "../models/Review.js";

export async function createReview(
  req,
  res
) {
  const {
    bookingId,
    rating,
    comment,
  } = req.body;

  const booking = await Booking.findOne({
    _id: bookingId,
    status: "COMPLETED",
  });

  if (!booking) {
    return res.status(400).json({
      error:
        "You can review only completed rentals",
    });
  }

  const isRenter =
    booking.renter.toString() === req.user.id;

  const isOwner =
    booking.owner.toString() === req.user.id;

  if (!isRenter && !isOwner) {
    return res.status(403).json({
      error: "Not part of this rental",
    });
  }

  const reviewee = isRenter
    ? booking.owner
    : booking.renter;

  const review = await Review.create({
    booking: bookingId,
    reviewer: req.user.id,
    reviewee,
    rating,
    comment,
  });

  res.status(201).json(review);
}

export async function getListingReviews(
  req,
  res
) {
  const bookings = await Booking.find({
    listing: req.params.listingId,
  }).select("_id");

  const reviews = await Review.find({
    booking: {
      $in: bookings.map(
        (booking) => booking._id
      ),
    },
  })
    .populate("reviewer", "fullName")
    .sort({
      createdAt: -1,
    });

  res.json(reviews);
}