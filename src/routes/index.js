import { Router } from "express";
import multer from "multer";

import {
  requireAuth,
  requireAdmin,
} from "../middleware/auth.js";

import * as auth from "../controllers/authController.js";
import * as listings from "../controllers/listingController.js";
import * as bookings from "../controllers/bookingController.js";
import * as reviews from "../controllers/reviewController.js";
import * as disputes from "../controllers/disputeController.js";

const router = Router();

const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(
      null,
      `${Date.now()}-${file.originalname.replace(
        /\s+/g,
        "-"
      )}`
    );
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

router.post(
  "/auth/register",
  auth.register
);

router.post(
  "/auth/login",
  auth.login
);

router.post(
  "/listings",
  requireAuth,
  listings.createListing
);

router.get(
  "/listings",
  listings.searchListings
);

router.get(
  "/listings/:id",
  listings.getListing
);

router.post(
  "/listings/availability-blocks",
  requireAuth,
  listings.blockDates
);

router.get(
  "/owner/earnings",
  requireAuth,
  listings.getOwnerEarnings
);

router.post(
  "/bookings/preview",
  requireAuth,
  bookings.previewBooking
);

router.post(
  "/bookings",
  requireAuth,
  bookings.createBooking
);

router.patch(
  "/bookings/:id/response",
  requireAuth,
  bookings.respondToBooking
);

router.patch(
  "/bookings/:id/returned",
  requireAuth,
  bookings.markReturned
);

router.post(
  "/reviews",
  requireAuth,
  reviews.createReview
);

router.get(
  "/listings/:listingId/reviews",
  reviews.getListingReviews
);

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