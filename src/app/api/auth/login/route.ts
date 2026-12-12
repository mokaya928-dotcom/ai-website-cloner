import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  VAULT_COOKIE,
  buildVaultToken,
  createSessionToken,
  findAccountByEmail,
  getCookieOptions,
  isValidEmail,
  normalizeEmail,
  toSessionUser,
  verifyPassword,
} from "@/lib/airbnb/auth";

export const runtime = "nodejs";

interface LoginPayload {
  email?: string;
  password?: string;
}

export async function POST(request: NextRequest) {
  let body: LoginPayload;
  try {
    body = (await request.json()) as LoginPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const email = normalizeEmail(body.email || "");
  const password = body.password || "";

  if (!isValidEmail(email) || !password) {
    return NextResponse.json(
      { error: "Please enter both your email address and password." },
      { status: 400 }
    );
  }

  const vaultToken = request.cookies.get(VAULT_COOKIE)?.value;
  const account = findAccountByEmail(email, vaultToken);
  if (!account) {
    return NextResponse.json(
      {
        error:
          "No account found for that email address. Switch to Create Account to sign up.",
      },
      { status: 401 }
    );
  }

  if (!verifyPassword(password, account.passwordHash)) {
    return NextResponse.json(
      { error: "Incorrect password. Please check your password and try again." },
      { status: 401 }
    );
  }

  const sessionUser = toSessionUser(account);
  const sessionToken = createSessionToken(sessionUser);
  const nextVaultToken = buildVaultToken(vaultToken, account);

  const response = NextResponse.json(
    {
      ok: true,
      user: sessionUser,
    },
    { status: 200 }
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

  return response;
}
