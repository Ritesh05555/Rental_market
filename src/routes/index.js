// import { Router } from "express";

// import {
//   requireAuth,
//   requireAdmin,
// } from "../middleware/auth.js";
// import { upload } from "../middleware/upload.js";

// import * as auth from "../controllers/authController.js";
// import * as listings from "../controllers/listingController.js";
// import * as bookings from "../controllers/bookingController.js";
// import * as reviews from "../controllers/reviewController.js";
// import * as disputes from "../controllers/disputeController.js";

// const router = Router();

// router.post(
//   "/auth/register",
//   auth.register
// );

// router.post(
//   "/auth/login",
//   auth.login
// );

// router.post(
//   "/listings",
//   requireAuth,
//   upload.array("photos", 5),
//   listings.createListing
// );

// router.get(
//   "/listings",
//   listings.searchListings
// );

// router.get(
//   "/listings/:id",
//   listings.getListing
// );

// router.post(
//   "/listings/availability-blocks",
//   requireAuth,
//   listings.blockDates
// );

// router.get(
//   "/owner/earnings",
//   requireAuth,
//   listings.getOwnerEarnings
// );

// router.post(
//   "/bookings/preview",
//   requireAuth,
//   bookings.previewBooking
// );

// router.post(
//   "/bookings",
//   requireAuth,
//   bookings.createBooking
// );

// router.patch(
//   "/bookings/:id/response",
//   requireAuth,
//   bookings.respondToBooking
// );

// router.patch(
//   "/bookings/:id/returned",
//   requireAuth,
//   bookings.markReturned
// );

// router.post(
//   "/reviews",
//   requireAuth,
//   reviews.createReview
// );

// router.get(
//   "/listings/:listingId/reviews",
//   reviews.getListingReviews
// );

// router.post(
//   "/disputes",
//   requireAuth,
//   upload.array("evidence", 5),
//   disputes.openDispute
// );

// router.get(
//   "/admin/disputes",
//   requireAuth,
//   requireAdmin,
//   disputes.listOpenDisputes
// );

// router.patch(
//   "/admin/disputes/:id/resolve",
//   requireAuth,
//   requireAdmin,
//   disputes.resolveDispute
// );

// export default router;

import { Router } from "express";

import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

import * as auth from "../controllers/authController.js";
import * as listings from "../controllers/listingController.js";
import * as bookings from "../controllers/bookingController.js";
import * as reviews from "../controllers/reviewController.js";
import * as disputes from "../controllers/disputeController.js";
import * as notifications from "../controllers/notificationController.js";

const router = Router();

router.post("/auth/register", auth.register);
router.post("/auth/login", auth.login);
router.get("/auth/me", requireAuth, auth.me);

router.post(
  "/listings",
  requireAuth,
  upload.array("photos", 8),
  listings.createListing
);
router.get("/listings", listings.searchListings);
router.get("/listings/:id", listings.getListing);
router.post(
  "/listings/:id/photos",
  requireAuth,
  upload.array("photos", 8),
  listings.addListingPhotos
);
router.delete("/listings/:id/photos", requireAuth, listings.removeListingPhoto);
router.post(
  "/listings/availability-blocks",
  requireAuth,
  listings.blockDates
);
router.get("/owner/earnings", requireAuth, listings.getOwnerEarnings);

router.get("/bookings/mine", requireAuth, bookings.getMyBookings);
router.post("/bookings/preview", requireAuth, bookings.previewBooking);
router.post("/bookings", requireAuth, bookings.createBooking);
router.patch("/bookings/:id/response", requireAuth, bookings.respondToBooking);
router.patch("/bookings/:id/returned", requireAuth, bookings.markReturned);

router.post("/reviews", requireAuth, reviews.createReview);
router.get("/listings/:listingId/reviews", reviews.getListingReviews);

router.get("/notifications", requireAuth, notifications.listNotifications);
router.patch("/notifications/read-all", requireAuth, notifications.markAllRead);

router.post(
  "/disputes",
  requireAuth,
  upload.array("evidence", 5),
  disputes.openDispute
);
router.get(
  "/admin/disputes",
  requireAuth,
  requireAdmin,
  disputes.listOpenDisputes
);
router.patch(
  "/admin/disputes/:id/resolve",
  requireAuth,
  requireAdmin,
  disputes.resolveDispute
);

export default router;