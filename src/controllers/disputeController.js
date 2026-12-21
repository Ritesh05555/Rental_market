// import Booking from "../models/Booking.js";
// import Dispute from "../models/Dispute.js";

// export async function openDispute(
//   req,
//   res
// ) {
//   const {
//     bookingId,
//     reason,
//     description,
//     evidence = [],
//   } = req.body;

//   const booking = await Booking.findById(
//     bookingId
//   );

//   if (!booking) {
//     return res.status(404).json({
//       error: "Booking not found",
//     });
//   }

//   const isParticipant =
//     booking.renter.toString() ===
//       req.user.id ||
//     booking.owner.toString() === req.user.id;

//   if (!isParticipant) {
//     return res.status(403).json({
//       error: "Not part of this rental",
//     });
//   }

//   const dispute = await Dispute.create({
//     booking: bookingId,
//     openedBy: req.user.id,
//     reason,
//     description,
//     evidence,
//   });

//   booking.status = "DISPUTED";
//   await booking.save();

//   res.status(201).json(dispute);
// }

// export async function listOpenDisputes(
//   req,
//   res
// ) {
//   const disputes = await Dispute.find({
//     status: "OPEN",
//   })
//     .populate("booking")
//     .populate(
//       "openedBy",
//       "fullName email"
//     )
//     .sort({
//       createdAt: 1,
//     });

//   res.json(disputes);
// }

// export async function resolveDispute(
//   req,
//   res
// ) {
//   const {
//     decision,
//     damageChargeCents = 0,
//   } = req.body;

//   const dispute = await Dispute.findById(
//     req.params.id
//   );

//   if (!dispute) {
//     return res.status(404).json({
//       error: "Dispute not found",
//     });
//   }

//   dispute.status = "RESOLVED";
//   dispute.adminDecision = decision;
//   dispute.resolvedAt = new Date();
//   await dispute.save();

//   await Booking.findByIdAndUpdate(
//     dispute.booking,
//     {
//       status: "COMPLETED",
//     }
//   );

//   res.json({
//     message: "Dispute resolved",
//     damageChargeCents,
//     decision,
//   });
// }

import Booking from "../models/Booking.js";
import Dispute from "../models/Dispute.js";
import { uploadFiles } from "../services/uploadService.js";

export async function openDispute(req, res) {
  try {
    const { bookingId, reason, description } = req.body;

    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({
        error: "Booking not found",
      });
    }

    const isParticipant =
      booking.renter.toString() === req.user.id ||
      booking.owner.toString() === req.user.id;

    if (!isParticipant) {
      return res.status(403).json({
        error: "Not part of this rental",
      });
    }

    const uploadedEvidence = await uploadFiles(
      req.files,
      "disputes"
    );
    const evidence = uploadedEvidence.map(({ url }) => url);

    const dispute = await Dispute.create({
      booking: bookingId,
      openedBy: req.user.id,
      reason,
      description,
      evidence,
    });

    booking.status = "DISPUTED";
    await booking.save();

    res.status(201).json(dispute);
  } catch (error) {
    res.status(500).json({
      error: error.message || "Could not open dispute",
    });
  }
}

export async function listOpenDisputes(req, res) {
  const disputes = await Dispute.find({
    status: "OPEN",
  })
    .populate("booking")
    .populate("openedBy", "fullName email")
    .sort({
      createdAt: 1,
    });

  res.json(disputes);
}

export async function resolveDispute(req, res) {
  const {
    decision,
    damageChargeCents = 0,
  } = req.body;

  const dispute = await Dispute.findById(req.params.id);

  if (!dispute) {
    return res.status(404).json({
      error: "Dispute not found",
    });
  }

  dispute.status = "RESOLVED";
  dispute.adminDecision = decision;
  dispute.resolvedAt = new Date();
  await dispute.save();

  await Booking.findByIdAndUpdate(dispute.booking, {
    status: "COMPLETED",
  });

  res.json({
    message: "Dispute resolved",
    damageChargeCents,
    decision,
  });
}