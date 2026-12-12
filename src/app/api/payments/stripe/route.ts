import { NextRequest, NextResponse } from "next/server";
import { readDb, updateBookingRecord } from "@/lib/airbnb/db";
import { sendPaymentLinkEmail } from "@/lib/airbnb/mailer";
import {
  createStripeCheckoutSession,
  isStripeConfigured,
} from "@/lib/airbnb/stripe";

export const runtime = "nodejs";

interface StripeCreatePayload {
  confirmationCode?: string;
  emailGuest?: boolean;
}

export async function POST(request: NextRequest) {
  let body: StripeCreatePayload;
  try {
    body = (await request.json()) as StripeCreatePayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const code = body.confirmationCode?.trim().toUpperCase();
  if (!code) {
    return NextResponse.json(
      { error: "Missing reservation confirmation code." },
      { status: 400 }
    );
  }

  if (!isStripeConfigured()) {
    return NextResponse.json(
      {
        error:
          "Stripe is not configured yet. Add STRIPE_SECRET_KEY in Vercel environment variables.",
        stripeConfigured: false,
      },
      { status: 503 }
    );
  }

  const db = await readDb();
  const booking = db.bookings.find((b) => b.confirmationCode === code);
  if (!booking) {
    return NextResponse.json(
      { error: `Reservation ${code} not found.` },
      { status: 404 }
    );
  }

  const origin =
    process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
    request.nextUrl.origin;

  const session = await createStripeCheckoutSession({
    confirmationCode: booking.confirmationCode,
    roomTitle: booking.roomTitle,
    city: booking.city,
    checkInLabel: booking.checkInLabel,
    checkOutLabel: booking.checkOutLabel,
    depositPercent: booking.depositPercent,
    amountUsd: booking.depositUsd,
    guestEmail: booking.guestEmail,
    guestName: booking.guestName,
    successUrl: `${origin}/trips?payment=success&code=${encodeURIComponent(booking.confirmationCode)}`,
    cancelUrl: `${origin}/trips?payment=cancelled&code=${encodeURIComponent(booking.confirmationCode)}`,
  });

  if (!session.ok || !session.url) {
    return NextResponse.json(
      { error: session.error || "Could not create Stripe payment link." },
      { status: 502 }
    );
  }

  await updateBookingRecord(booking.confirmationCode, {
    stripeSessionId: session.sessionId,
    stripePaymentUrl: session.url,
  });

  let emailed = false;
  if (body.emailGuest && booking.guestEmail) {
    const mail = await sendPaymentLinkEmail({
      confirmationCode: booking.confirmationCode,
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      roomTitle: booking.roomTitle,
      city: booking.city,
      checkInLabel: booking.checkInLabel,
      checkOutLabel: booking.checkOutLabel,
      depositPercent: booking.depositPercent,
      depositUsd: booking.depositUsd,
      balanceDueUsd: booking.balanceDueUsd,
      paymentMethod: booking.paymentMethod,
      paymentUrl: session.url,
    });
    emailed = mail.sent;
  }

  return NextResponse.json({
    ok: true,
    url: session.url,
    sessionId: session.sessionId,
    emailed,
  });
}
