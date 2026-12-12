import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  VAULT_COOKIE,
  VERIFY_COOKIE,
  checkVerificationToken,
  createSessionToken,
  findAccountByEmail,
  getCookieOptions,
  hashPassword,
  isValidEmail,
  normalizeEmail,
  saveAccount,
  toSessionUser,
  type StoredAccount,
} from "@/lib/airbnb/auth";
import { sendAccountCreatedEmails } from "@/lib/airbnb/mailer";

export const runtime = "nodejs";

interface SignupPayload {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  code?: string;
}

export async function POST(request: NextRequest) {
  let body: SignupPayload;
  try {
    body = (await request.json()) as SignupPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const name = (body.name || "").trim();
  const email = normalizeEmail(body.email || "");
  const phone = (body.phone || "").trim() || undefined;
  const password = body.password || "";
  const code = (body.code || "").trim();

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Please enter your full name (at least 2 characters)." },
      { status: 400 }
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  if (!phone || phone.replace(/\D/g, "").length < 7) {
    return NextResponse.json(
      { error: "Please enter a valid phone or WhatsApp number." },
      { status: 400 }
    );
  }

  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters long." },
      { status: 400 }
    );
  }

  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json(
      { error: "Please enter the 6-digit verification code sent to your email." },
      { status: 400 }
    );
  }

  const verifyToken = request.cookies.get(VERIFY_COOKIE)?.value;
  const verification = checkVerificationToken(verifyToken, email, code);
  if (!verification.ok) {
    return NextResponse.json(
      { error: verification.reason || "Invalid verification code." },
      { status: 400 }
    );
  }

  const vaultToken = request.cookies.get(VAULT_COOKIE)?.value;
  if (findAccountByEmail(email, vaultToken)) {
    return NextResponse.json(
      { error: "An account with this email already exists. Please log in." },
      { status: 409 }
    );
  }

  const account: StoredAccount = {
    id: `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`,
    name,
    email,
    phone,
    passwordHash: hashPassword(password),
    verified: true,
    createdAt: new Date().toISOString(),
  };

  const nextVaultToken = saveAccount(account, vaultToken);
  const sessionUser = toSessionUser(account);
  const sessionToken = createSessionToken(sessionUser);

  const mailResult = await sendAccountCreatedEmails({
    name: account.name,
    email: account.email,
    phone: account.phone,
  });

  const response = NextResponse.json(
    {
      ok: true,
      user: sessionUser,
      emailSent: mailResult.guestMail.sent,
    },
    { status: 201 }
  );

  response.cookies.set(
    SESSION_COOKIE,
    sessionToken,
    getCookieOptions(30 * 24 * 60 * 60)
  );
  response.cookies.set(
    VAULT_COOKIE,
    nextVaultToken,
    getCookieOptions(90 * 24 * 60 * 60)
  );
  response.cookies.set(VERIFY_COOKIE, "", getCookieOptions(0));

  return response;
}
