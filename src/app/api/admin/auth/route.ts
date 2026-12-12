import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  createAdminSessionToken,
  getAdminCookieOptions,
  isAdminRequest,
  isCustomAdminPasswordSet,
  verifyAdminPassword,
} from "@/lib/airbnb/adminAuth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return NextResponse.json({
    authenticated: isAdminRequest(request),
    customPasswordConfigured: isCustomAdminPasswordSet(),
  });
}

export async function POST(request: NextRequest) {
  let body: { password?: string };
  try {
    body = (await request.json()) as { password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const password = body.password || "";
  if (!verifyAdminPassword(password)) {
    return NextResponse.json(
      { error: "Incorrect admin passcode." },
      { status: 401 }
    );
  }

  const token = createAdminSessionToken();
  const response = NextResponse.json({
    ok: true,
    authenticated: true,
    customPasswordConfigured: isCustomAdminPasswordSet(),
  });
  response.cookies.set(
    ADMIN_COOKIE,
    token,
    getAdminCookieOptions(7 * 24 * 60 * 60)
  );
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true, authenticated: false });
  response.cookies.set(ADMIN_COOKIE, "", getAdminCookieOptions(0));
  return response;
}
