import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, isValidEmail, readSessionToken } from "@/lib/airbnb/auth";
import { doesRangeOverlapBlocked } from "@/lib/airbnb/dates";
import { getBlockedRangesForRoom, saveBookingRecord } from "@/lib/airbnb/db";
import { sendBookingConfirmationEmails } from "@/lib/airbnb/mailer";
import { isStripeConfigured } from "@/lib/airbnb/stripe";

export const runtime = "nodejs";

interface BookingRequest {
  roomId?: string;
  roomTitle?: string;
  roomImage?: string;
  city?: string;
  checkInIso?: string;
  checkOutIso?: string;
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
  guestLocation?: string;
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
  const guestPhone = body.guestPhone?.trim() || sessionUser?.phone || "";
  const guestLocation = body.guestLocation?.trim() || "";
  const preferredContact = body.preferredContact?.trim() || "Text / SMS";
  const guestNotes = body.guestNotes?.trim() || undefined;

  if (!sessionUser && (!guestName || !guestEmail)) {
    return NextResponse.json(
      { error: "Please create an account or sign in before reserving." },
      { status: 401 }
    );
  }
  if (guestName.length < 2) {
    return NextResponse.json(
      { error: "Please enter your full name before reserving." },
      { status: 400 }
    );
  }
  if (!isValidEmail(guestEmail)) {
    return NextResponse.json(
      { error: "Please enter a valid email address before reserving." },
      { status: 400 }
    );
  }
  if (guestPhone.replace(/\D/g, "").length < 7) {
    return NextResponse.json(
      { error: "Please enter a valid phone or WhatsApp number before reserving." },
      { status: 400 }
    );
  }
  if (guestLocation.length < 2) {
    return NextResponse.json(
      { error: "Please enter your home city and state/country before reserving." },
      { status: 400 }
    );
  }

  const totalUsd = Math.max(1, Math.round(body.totalUsd ?? 450));
  const depositPercent = body.depositPercent === 100 ? 100 : 80;
  const depositUsd = Math.round((totalUsd * depositPercent) / 100);
  const balanceDueUsd = Math.max(0, totalUsd - depositUsd);
  const confirmationCode = `HM${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

  const checkInIso = body.checkInIso?.trim() || "";
  const checkOutIso = body.checkOutIso?.trim() || "";
  if (checkInIso && checkOutIso) {
    const blocked = await getBlockedRangesForRoom(body.roomId);
    if (doesRangeOverlapBlocked(checkInIso, checkOutIso, blocked)) {
      return NextResponse.json(
        {
          error:
            "Those dates were just held or booked by another guest. Please select different dates on the calendar.",
        },
        { status: 409 }
      );
    }
  }

  const checkInLabel = body.checkInLabel ?? "Upcoming Check-In";
  const checkOutLabel = body.checkOutLabel ?? "Upcoming Check-Out";
  const nights = body.nights ?? 2;
  const guests = body.guests ?? 2;
  const city = body.city ?? "United States";
  const paymentMethod = body.paymentMethod?.trim() || "Zelle (Instant Bank Transfer)";

  const nowIso = new Date().toISOString();
  const statusLabel =
    depositPercent === 80
      ? "Dates Held 24h · Pending Manager Deposit"
      : "Dates Held 24h · Full Payment via Manager";

  await saveBookingRecord({
    id: confirmationCode,
    confirmationCode,
    roomId: body.roomId,
    roomTitle: body.roomTitle,
    roomImage: body.roomImage ?? "/sites/airbnb/listings/us-0-0.webp",
    city,
    checkInIso,
    checkOutIso,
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
    guestLocation,
    preferredContact,
    guestNotes,
    status: "held",
    statusLabel,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const mailResult = await sendBookingConfirmationEmails({
    confirmationCode,
    guestName,
    guestEmail,
    guestPhone,
    guestLocation,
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
      stripeConfigured: isStripeConfigured(),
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
        guestLocation,
        preferredContact,
        status: statusLabel,
        createdAt: nowIso,
      },
    },
    { status: 201 }
  );
}
