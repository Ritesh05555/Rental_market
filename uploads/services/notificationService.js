import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: String,
    title: String,
    body: String,
    read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Notification =
  mongoose.models.Notification ||
  mongoose.model(
    "Notification",
    notificationSchema
  );

export async function notify({
  userId,
  type,
  title,
  body,
  email,
  phone,
}) {
  await Notification.create({
    user: userId,
    type,
    title,
    body,
  });

  // Replace with Resend/SendGrid for email
  // and Twilio for SMS in production.
  console.log(
    `EMAIL to ${email || "user"}: ${title}`
  );

  if (phone) {
    console.log(`SMS to ${phone}: ${title}`);
  }
}