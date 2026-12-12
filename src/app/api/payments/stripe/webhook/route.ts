import { NextRequest, NextResponse } from "next/server";
import { updateBookingRecord } from "@/lib/airbnb/db";
import { sendPaidReceiptEmail } from "@/lib/airbnb/mailer";
import { verifyStripeWebhookSignature } from "@/lib/airbnb/stripe";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const sig = request.headers.get("stripe-signature");

  if (!verifyStripeWebhookSignature(rawBody, sig)) {
    return NextResponse.json(
      { error: "Invalid Stripe webhook signature." },
      { status: 400 }
    );
  }

  let event: {
    type?: string;
    data?: {
      object?: {
        id?: string;
        client_reference_id?: string;
        metadata?: { confirmationCode?: string };
      };
    };
  };

  try {
    event = JSON.parse(rawBody) as typeof event;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const obj = event.data?.object;
    const code = (
      obj?.metadata?.confirmationCode ||
      obj?.client_reference_id ||
      ""
    ).toUpperCase();

    if (code) {
      const updated = await updateBookingRecord(code, {
        status: "deposit_paid",
        statusLabel: "Confirmed · Deposit Paid via Stripe",
        paidAt: new Date().toISOString(),
        stripeSessionId: obj?.id,
      });

      if (updated) {
        await sendPaidReceiptEmail({
          confirmationCode: updated.confirmationCode,
          guestName: updated.guestName,
          guestEmail: updated.guestEmail,
          roomTitle: updated.roomTitle,
          city: updated.city,
          checkInLabel: updated.checkInLabel,
          checkOutLabel: updated.checkOutLabel,
          totalUsd: updated.totalUsd,
          amountPaidUsd: updated.depositUsd,
          balanceDueUsd: updated.balanceDueUsd,
          paymentMethod: `Stripe (${updated.paymentMethod})`,
        }).catch(() => {});
      }
    }
  }

  return NextResponse.json({ received: true });
}
