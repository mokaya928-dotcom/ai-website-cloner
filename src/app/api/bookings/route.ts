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
  depositPercent?: number;
  promoCode?: string;
  discountUsd?: number;
  paymentMethod?: string;
  guestName?: string;
  guestEmail?: string;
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

  const guestName = body.guestName?.trim() || "";
  const guestEmail = body.guestEmail?.trim() || "";
  if (!guestName || !guestEmail) {
    return NextResponse.json(
      { error: "Please create an account or sign in before reserving." },
      { status: 401 }
    );
  }

  const totalUsd = Math.max(1, Math.round(body.totalUsd ?? 450));
  const depositPercent = body.depositPercent === 100 ? 100 : 80;
  const depositUsd = Math.round((totalUsd * depositPercent) / 100);
  const balanceDueUsd = Math.max(0, totalUsd - depositUsd);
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
        totalUsd,
        depositPercent,
        depositUsd,
        balanceDueUsd,
        discountUsd: Math.max(0, Math.round(body.discountUsd ?? 0)),
        promoCode: body.promoCode?.trim().toUpperCase() || undefined,
        paymentMethod: body.paymentMethod?.trim() || "Card (80% Deposit)",
        guestName,
        guestEmail,
        status:
          depositPercent === 80
            ? "Confirmed · 80% Deposit Paid"
            : "Confirmed · Paid in Full",
        createdAt: new Date().toISOString(),
      },
    },
    { status: 201 }
  );
}
