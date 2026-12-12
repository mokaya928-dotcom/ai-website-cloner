import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE,
  createOAuthStateToken,
  getCookieOptions,
  getGoogleOAuthCredentials,
  sanitizeReturnTo,
} from "@/lib/airbnb/auth";

export const runtime = "nodejs";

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

export async function GET(request: NextRequest) {
  const returnTo = sanitizeReturnTo(request.nextUrl.searchParams.get("next"));
  const origin = getRequestOrigin(request);
  const creds = getGoogleOAuthCredentials();

  if (!creds) {
    const fallbackUrl = new URL("/login", origin);
    fallbackUrl.searchParams.set("google_setup", "1");
    if (returnTo !== "/") fallbackUrl.searchParams.set("next", returnTo);
    return NextResponse.redirect(fallbackUrl);
  }

  const state = crypto.randomBytes(24).toString("hex");
  const stateToken = createOAuthStateToken(state, returnTo);
  const redirectUri = `${origin}/api/auth/google/callback`;

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", creds.clientId);
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("state", state);
  googleAuthUrl.searchParams.set("prompt", "select_account");
  googleAuthUrl.searchParams.set("access_type", "online");

  const response = NextResponse.redirect(googleAuthUrl);
  response.cookies.set(OAUTH_STATE_COOKIE, stateToken, getCookieOptions(10 * 60));
  return response;
}
