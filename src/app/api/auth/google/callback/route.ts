import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  VAULT_COOKIE,
  createSessionToken,
  findAccountByEmail,
  getCookieOptions,
  getGoogleOAuthCredentials,
  hashPassword,
  normalizeEmail,
  readOAuthStateToken,
  saveAccount,
  toSessionUser,
  type StoredAccount,
} from "@/lib/airbnb/auth";
import { sendAccountCreatedEmails } from "@/lib/airbnb/mailer";

export const runtime = "nodejs";

interface GoogleTokenResponse {
  access_token?: string;
  id_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleUserInfo {
  sub?: string;
  name?: string;
  given_name?: string;
  email?: string;
  email_verified?: boolean;
  picture?: string;
}

function getRequestOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return request.nextUrl.origin;
}

function redirectWithError(origin: string, code: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("auth_error", code);
  const res = NextResponse.redirect(url);
  res.cookies.set(OAUTH_STATE_COOKIE, "", getCookieOptions(0));
  return res;
}

export async function GET(request: NextRequest) {
  const origin = getRequestOrigin(request);
  const creds = getGoogleOAuthCredentials();
  if (!creds) {
    return redirectWithError(origin, "google_not_configured");
  }

  const oauthError = request.nextUrl.searchParams.get("error");
  if (oauthError) {
    return redirectWithError(origin, "google_cancelled");
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const stateCookie = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const parsedState = readOAuthStateToken(stateCookie);

  if (!code || !state || !parsedState || parsedState.state !== state) {
    return redirectWithError(origin, "google_state_mismatch");
  }

  const redirectUri = `${origin}/api/auth/google/callback`;

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("[google-oauth] token exchange failed:", tokenData);
      return redirectWithError(origin, "google_token_failed");
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const profile = (await userRes.json()) as GoogleUserInfo;
    if (!userRes.ok || !profile.email) {
      console.error("[google-oauth] userinfo failed:", profile);
      return redirectWithError(origin, "google_profile_failed");
    }

    const email = normalizeEmail(profile.email);
    const displayName =
      profile.name?.trim() ||
      profile.given_name?.trim() ||
      email.split("@")[0] ||
      "Traveler";

    const vaultToken = request.cookies.get(VAULT_COOKIE)?.value;
    const existing = findAccountByEmail(email, vaultToken);

    let account: StoredAccount;
    let isNewAccount = false;

    if (existing) {
      account = {
        ...existing,
        name: existing.name || displayName,
        avatar: profile.picture || existing.avatar,
        verified: true,
      };
    } else {
      isNewAccount = true;
      account = {
        id: `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`,
        name: displayName,
        email,
        avatar: profile.picture,
        provider: "google",
        passwordHash: hashPassword(crypto.randomBytes(24).toString("hex")),
        verified: Boolean(profile.email_verified ?? true),
        createdAt: new Date().toISOString(),
      };
    }

    const nextVaultToken = saveAccount(account, vaultToken);
    const sessionUser = toSessionUser(account);
    const sessionToken = createSessionToken(sessionUser);

    if (isNewAccount) {
      await sendAccountCreatedEmails({
        name: account.name,
        email: account.email,
      });
    }

    const destination = new URL(parsedState.returnTo || "/", origin);
    const response = NextResponse.redirect(destination);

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
    response.cookies.set(OAUTH_STATE_COOKIE, "", getCookieOptions(0));

    return response;
  } catch (err) {
    console.error("[google-oauth] callback error:", err);
    return redirectWithError(origin, "google_callback_error");
  }
}
