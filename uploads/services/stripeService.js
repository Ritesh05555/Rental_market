import dotenv from "dotenv";
import Stripe from "stripe";

dotenv.config();

export const stripe = new Stripe(
  process.env.STRIPE_SECRET_KEY,
  {
    apiVersion: "2024-06-20",
  }
);

export async function createRentalPaymentIntent({
  amountCents,
  currency = "usd",
  customerEmail,
  bookingId,
}) {
  return stripe.paymentIntents.create({
    amount: amountCents,
    currency,
    capture_method: "manual",
    automatic_payment_methods: {
      enabled: true,
    },
    receipt_email: customerEmail,
    metadata: {
      bookingId,
      purpose: "RENTAL_PAYMENT",
    },
  });
}

export async function createDepositPaymentIntent({
  amountCents,
  currency = "usd",
  customerEmail,
  bookingId,
}) {
  if (amountCents <= 0) {
    return null;
  }

  return stripe.paymentIntents.create({
    amount: amountCents,
    currency,
    capture_method: "manual",
    automatic_payment_methods: {
      enabled: true,
    },
    receipt_email: customerEmail,
    metadata: {
      bookingId,
      purpose: "SECURITY_DEPOSIT",
    },
  });
}

export async function capturePaymentIntent(
  paymentIntentId
) {
  return stripe.paymentIntents.capture(
    paymentIntentId
  );
}

export async function cancelPaymentIntent(
  paymentIntentId
) {
  return stripe.paymentIntents.cancel(
    paymentIntentId
  );
}