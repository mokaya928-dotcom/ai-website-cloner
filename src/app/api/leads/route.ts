import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, isValidEmail, readSessionToken } from "@/lib/airbnb/auth";
import { saveLeadRecord } from "@/lib/airbnb/db";
import {
  sendLeadCaptureEmails,
  type LeadCaptureKind,
} from "@/lib/airbnb/mailer";

export const runtime = "nodejs";

interface LeadPayload {
  kind?: LeadCaptureKind;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  guestLocation?: string;
  preferredContact?: string;
  notes?: string;
  roomId?: string;
  roomTitle?: string;
  city?: string;
  checkInLabel?: string;
  checkOutLabel?: string;
  nights?: number;
  guests?: number;
  totalUsd?: number;
  depositPercent?: number;
  depositUsd?: number;
  paymentMethod?: string;
  sourcePage?: string;
}

export async function POST(request: NextRequest) {
  let body: LeadPayload;
  try {
    // Support both standard fetch JSON and navigator.sendBeacon text/plain payloads
    const raw = await request.text();
    body = (raw ? JSON.parse(raw) : {}) as LeadPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const kind: LeadCaptureKind =
    body.kind === "quote_callback" || body.kind === "signup_started"
      ? body.kind
      : "abandoned_checkout";

  const sessionUser = readSessionToken(
    request.cookies.get(SESSION_COOKIE)?.value
  );

  const guestName = (body.guestName || sessionUser?.name || "").trim();
  const guestEmail = (body.guestEmail || sessionUser?.email || "").trim();
  const guestPhone = (body.guestPhone || sessionUser?.phone || "").trim();

  if (kind === "quote_callback") {
    if (guestName.length < 2) {
      return NextResponse.json(
        { error: "Please enter your name so our Property Manager can address you." },
        { status: 400 }
      );
    }
    if (!isValidEmail(guestEmail) && guestPhone.length < 7) {
      return NextResponse.json(
        { error: "Please provide a valid email address or phone number." },
        { status: 400 }
      );
    }
  } else if (!isValidEmail(guestEmail) && guestPhone.length < 7) {
    // Nothing reachable to follow up with — acknowledge quietly
    return NextResponse.json({ ok: true, skipped: true }, { status: 200 });
  }

  const referenceId = `LD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const totalUsd =
    typeof body.totalUsd === "number" && body.totalUsd > 0
      ? Math.round(body.totalUsd)
      : undefined;
  const depositPercent = body.depositPercent === 100 ? 100 : 80;
  const depositUsd =
    typeof body.depositUsd === "number" && body.depositUsd > 0
      ? Math.round(body.depositUsd)
      : totalUsd
        ? Math.round((totalUsd * depositPercent) / 100)
        : undefined;

  const nowIso = new Date().toISOString();
  await saveLeadRecord({
    id: referenceId,
    referenceId,
    kind,
    guestName: guestName || "Website Guest",
    guestEmail,
    guestPhone: guestPhone || undefined,
    guestLocation: body.guestLocation?.trim() || undefined,
    preferredContact: body.preferredContact?.trim() || undefined,
    notes: body.notes?.trim() || undefined,
    roomId: body.roomId?.trim() || undefined,
    roomTitle: body.roomTitle?.trim() || undefined,
    city: body.city?.trim() || undefined,
    checkInLabel: body.checkInLabel?.trim() || undefined,
    checkOutLabel: body.checkOutLabel?.trim() || undefined,
    nights: typeof body.nights === "number" ? body.nights : undefined,
    guests: typeof body.guests === "number" ? body.guests : undefined,
    totalUsd,
    depositPercent,
    depositUsd,
    paymentMethod: body.paymentMethod?.trim() || undefined,
    sourcePage: body.sourcePage?.trim() || undefined,
    status: "new",
    createdAt: nowIso,
    updatedAt: nowIso,
  }).catch(() => {});

  const result = await sendLeadCaptureEmails({
    referenceId,
    kind,
    guestName: guestName || "Website Guest",
    guestEmail,
    guestPhone: guestPhone || undefined,
    guestLocation: body.guestLocation?.trim() || undefined,
    preferredContact: body.preferredContact?.trim() || undefined,
    notes: body.notes?.trim() || undefined,
    roomId: body.roomId?.trim() || undefined,
    roomTitle: body.roomTitle?.trim() || undefined,
    city: body.city?.trim() || undefined,
    checkInLabel: body.checkInLabel?.trim() || undefined,
    checkOutLabel: body.checkOutLabel?.trim() || undefined,
    nights: typeof body.nights === "number" ? body.nights : undefined,
    guests: typeof body.guests === "number" ? body.guests : undefined,
    totalUsd,
    depositPercent,
    depositUsd,
    paymentMethod: body.paymentMethod?.trim() || undefined,
    sourcePage: body.sourcePage?.trim() || undefined,
  });

  return NextResponse.json(
    {
      ok: true,
      referenceId,
      adminNotified: result.adminMail.sent,
      guestEmailed: Boolean(result.guestMail?.sent),
    },
    { status: 201 }
  );
}
