import { NextRequest, NextResponse } from "next/server";

interface BookingRequest {
  roomId?: string;
  roomTitle?: string;
  roomImage?: string;
  city?: string;
  checkInLabel?: string;
  checkOutLabel?: string;
  nights?: number;
  guests?: number;
  totalUsd?: number;
}

export async function POST(request: NextRequest) {
  let body: BookingRequest;
  try {
    body = (await request.json()) as BookingRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (!body.roomId || !body.roomTitle) {
    return NextResponse.json(
      { error: "Missing listing details for booking" },
      { status: 400 }
    );
  }

  const confirmationCode = `HM${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

  return NextResponse.json(
    {
      ok: true,
      booking: {
        id: confirmationCode,
        confirmationCode,
        roomId: body.roomId,
        roomTitle: body.roomTitle,
        roomImage: body.roomImage ?? "/sites/airbnb/listings/us-0-0.webp",
        city: body.city ?? "United States",
        checkInLabel: body.checkInLabel ?? "Dec 18, 2026",
        checkOutLabel: body.checkOutLabel ?? "Dec 20, 2026",
        nights: body.nights ?? 2,
        guests: body.guests ?? 2,
        totalUsd: body.totalUsd ?? 450,
        status: "Confirmed",
        createdAt: new Date().toISOString(),
      },
    },
    { status: 201 }
  );
}
