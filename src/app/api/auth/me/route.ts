import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  isGoogleOAuthConfigured,
  readSessionToken,
} from "@/lib/airbnb/auth";
import { isEmailDeliveryConfigured } from "@/lib/airbnb/mailer";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = readSessionToken(token);

  return NextResponse.json(
    {
      authenticated: Boolean(user),
      user,
      smtpConfigured: isEmailDeliveryConfigured(),
      googleConfigured: isGoogleOAuthConfigured(),
    },
    { status: 200 }
  );
}
