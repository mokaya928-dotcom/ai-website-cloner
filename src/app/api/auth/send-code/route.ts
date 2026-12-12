import { NextRequest, NextResponse } from "next/server";
import {
  VERIFY_COOKIE,
  VAULT_COOKIE,
  createVerificationToken,
  findAccountByEmail,
  generateVerificationCode,
  getCookieOptions,
  isValidEmail,
  normalizeEmail,
} from "@/lib/airbnb/auth";
import {
  sendLeadCaptureEmails,
  sendVerificationCodeEmail,
} from "@/lib/airbnb/mailer";
import { saveLeadRecord } from "@/lib/airbnb/db";

export const runtime = "nodejs";

interface SendCodePayload {
  email?: string;
  name?: string;
  phone?: string;
  sourcePage?: string;
}

export async function POST(request: NextRequest) {
  let body: SendCodePayload;
  try {
    body = (await request.json()) as SendCodePayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const email = normalizeEmail(body.email || "");
  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }
  const phone = (body.phone || "").trim();
  if (phone.replace(/\D/g, "").length < 7) {
    return NextResponse.json(
      { error: "Please enter a valid phone or WhatsApp number." },
      { status: 400 }
    );
  }

  const vaultToken = request.cookies.get(VAULT_COOKIE)?.value;
  const existing = findAccountByEmail(email, vaultToken);
  if (existing) {
    return NextResponse.json(
      {
        error:
          "An account with this email already exists. Switch to Log In instead.",
      },
      { status: 409 }
    );
  }

  const code = generateVerificationCode();
  const verifyToken = createVerificationToken(email, code);
  const mail = await sendVerificationCodeEmail({
    toEmail: email,
    name: body.name,
    code,
  });

  // Save & notify admin of sign-up start so partial sign-ups can still be followed up
  const leadRef = `SU-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const nowIso = new Date().toISOString();
  await saveLeadRecord({
    id: leadRef,
    referenceId: leadRef,
    kind: "signup_started",
    guestName: (body.name || "").trim() || "New Guest",
    guestEmail: email,
    guestPhone: phone,
    preferredContact: "Email",
    sourcePage: (body.sourcePage || "").trim() || undefined,
    status: "new",
    createdAt: nowIso,
    updatedAt: nowIso,
  }).catch(() => {});
  await sendLeadCaptureEmails({
    referenceId: leadRef,
    kind: "signup_started",
    guestName: (body.name || "").trim() || "New Guest",
    guestEmail: email,
    guestPhone: (body.phone || "").trim() || undefined,
    preferredContact: "Email",
    sourcePage: (body.sourcePage || "").trim() || undefined,
  }).catch(() => {});

  const responsePayload = mail.sent
    ? {
        ok: true,
        deliveryMode: "smtp" as const,
        message: `We sent a 6-digit verification code to ${email}.`,
      }
    : {
        ok: true,
        deliveryMode: "preview" as const,
        previewCode: code,
        message:
          "Email delivery is in preview mode. Use the verification code below to finish sign-up.",
      };

  const response = NextResponse.json(responsePayload, { status: 200 });
  response.cookies.set(VERIFY_COOKIE, verifyToken, getCookieOptions(10 * 60));
  return response;
}
