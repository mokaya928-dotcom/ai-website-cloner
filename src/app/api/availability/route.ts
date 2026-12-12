import { NextRequest, NextResponse } from "next/server";
import { getBlockedRangesForRoom, readDb } from "@/lib/airbnb/db";
import { isStripeConfigured } from "@/lib/airbnb/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const roomId = request.nextUrl.searchParams.get("roomId")?.trim();
  if (!roomId) {
    return NextResponse.json(
      { error: "Missing roomId query parameter." },
      { status: 400 }
    );
  }

  const [blockedRanges, db] = await Promise.all([
    getBlockedRangesForRoom(roomId),
    readDb(),
  ]);

  const override = db.listingOverrides[roomId] ?? null;

  return NextResponse.json({
    roomId,
    blockedRanges,
    override,
    stripeConfigured: isStripeConfigured(),
  });
}
