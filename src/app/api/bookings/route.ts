import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, readSessionToken } from "@/lib/airbnb/auth";
import { sendBookingConfirmationEmails } from "@/lib/airbnb/mailer";

export const runtime = "nodejs";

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
  guestPhone?: string;
  preferredContact?: string;
  guestNotes?: string;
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

  const sessionUser = readSessionToken(
    request.cookies.get(SESSION_COOKIE)?.value
  );
  const guestName = body.guestName?.trim() || sessionUser?.name || "";
  const guestEmail = body.guestEmail?.trim() || sessionUser?.email || "";
  const guestPhone = body.guestPhone?.trim() || sessionUser?.phone || undefined;
  const preferredContact = body.preferredContact?.trim() || undefined;
  const guestNotes = body.guestNotes?.trim() || undefined;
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

  const checkInLabel = body.checkInLabel ?? "Dec 18, 2026";
  const checkOutLabel = body.checkOutLabel ?? "Dec 20, 2026";
  const nights = body.nights ?? 2;
  const guests = body.guests ?? 2;
  const city = body.city ?? "United States";
  const paymentMethod = body.paymentMethod?.trim() || "Card (80% Deposit)";

  const mailResult = await sendBookingConfirmationEmails({
    confirmationCode,
    guestName,
    guestEmail,
    guestPhone,
    preferredContact,
    guestNotes,
    roomTitle: body.roomTitle,
    city,
    checkInLabel,
    checkOutLabel,
    nights,
    guests,
    totalUsd,
    depositPercent,
    depositUsd,
    balanceDueUsd,
    paymentMethod,
  });

  return NextResponse.json(
    {
      ok: true,
      emailSent: mailResult.guestMail.sent,
      booking: {
        id: confirmationCode,
        confirmationCode,
        roomId: body.roomId,
        roomTitle: body.roomTitle,
        roomImage: body.roomImage ?? "/sites/airbnb/listings/us-0-0.webp",
        city,
        checkInLabel,
        checkOutLabel,
        nights,
        guests,
        totalUsd,
        depositPercent,
        depositUsd,
        balanceDueUsd,
        discountUsd: Math.max(0, Math.round(body.discountUsd ?? 0)),
        promoCode: body.promoCode?.trim().toUpperCase() || undefined,
        paymentMethod,
        guestName,
        guestEmail,
        guestPhone,
        preferredContact,
        status:
          depositPercent === 80
            ? "Dates Held 24h · Pending Manager Deposit"
            : "Dates Held 24h · Full Payment via Manager",
        createdAt: new Date().toISOString(),
      },
    },
    { status: 201 }
  );
}
