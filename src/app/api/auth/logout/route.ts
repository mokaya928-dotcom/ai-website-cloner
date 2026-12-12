import { NextResponse } from "next/server";
import { SESSION_COOKIE, getCookieOptions } from "@/lib/airbnb/auth";

export const runtime = "nodejs";

export async function POST() {
  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set(SESSION_COOKIE, "", getCookieOptions(0));
  return response;
}
