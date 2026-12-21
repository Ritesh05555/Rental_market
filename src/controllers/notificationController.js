// import Notification from "../models/Notification.js";

// export async function listNotifications(req, res) {
//   const items = await Notification.find({ user: req.user.id })
//     .sort({ createdAt: -1 })
//     .limit(50);
//   res.json(items);
// }

// export async function markAllRead(req, res) {
//   await Notification.updateMany(
//     { user: req.user.id, read: false },
//     { read: true }
//   );
//   res.json({ message: "All notifications marked as read" });
// }


import Notification from "../models/Notification.js";

export async function listNotifications(req, res) {
  const items = await Notification.find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .limit(50);
  res.json(items);
}

export async function markAllRead(req, res) {
  await Notification.updateMany(
    { user: req.user.id, read: false },
    { read: true }
  );
  res.json({ message: "All notifications marked as read" });
}