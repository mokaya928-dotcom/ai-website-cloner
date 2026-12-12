import { NextResponse } from "next/server";
import { readDb } from "@/lib/airbnb/db";
import { isStripeConfigured } from "@/lib/airbnb/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDb();
  const s = db.settings;

  return NextResponse.json({
    businessName: s.businessName,
    supportEmail: s.supportEmail,
    supportPhone: s.supportPhone,
    whatsappNumber: s.whatsappNumber,
    telegramUsername: s.telegramUsername,
    telegramEnabled: s.telegramEnabled,
    defaultDepositPercent: s.defaultDepositPercent,
    stripeConfigured: isStripeConfigured(),
  });
}
