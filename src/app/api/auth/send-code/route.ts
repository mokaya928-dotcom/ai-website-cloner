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
import { sendVerificationCodeEmail } from "@/lib/airbnb/mailer";

export const runtime = "nodejs";

interface SendCodePayload {
  email?: string;
  name?: string;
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

  const responsePayload = mail.sent
    ? {
        ok: true,
        deliveryMode: "smtp" as const,
        sender: mail.from,
        message: `We sent a 6-digit verification code to ${email} from ${mail.from}.`,
      }
    : {
        ok: true,
        deliveryMode: "preview" as const,
        sender: mail.from,
        previewCode: code,
        message: `Gmail SMTP is in preview mode (add SMTP_PASS for ${mail.from} in .env.local to send live emails). Use the preview code below to finish sign-up.`,
        smtpError: mail.error,
      };

  const response = NextResponse.json(responsePayload, { status: 200 });
  response.cookies.set(VERIFY_COOKIE, verifyToken, getCookieOptions(10 * 60));
  return response;
}
