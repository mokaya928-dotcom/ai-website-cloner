import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  isGoogleOAuthConfigured,
  readSessionToken,
} from "@/lib/airbnb/auth";
import { getSenderEmail, isSmtpConfigured } from "@/lib/airbnb/mailer";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = readSessionToken(token);

  return NextResponse.json(
    {
      authenticated: Boolean(user),
      user,
      smtpConfigured: isSmtpConfigured(),
      googleConfigured: isGoogleOAuthConfigured(),
      senderEmail: getSenderEmail(),
    },
    { status: 200 }
  );
}
