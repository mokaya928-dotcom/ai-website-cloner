import { NextRequest, NextResponse } from "next/server";
import { sendSupportInquiryEmail } from "@/lib/airbnb/mailer";

export const runtime = "nodejs";

interface InquiryPayload {
  topic?: string;
  name?: string;
  email?: string;
  message?: string;
  metadata?: Record<string, string | number>;
}

export async function POST(request: NextRequest) {
  let body: InquiryPayload;
  try {
    body = (await request.json()) as InquiryPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const topic = body.topic?.trim() || "General";
  const name = body.name?.trim() || "Guest";
  const email = body.email?.trim() || "";
  const message = body.message?.trim() || "";
  const isLiveHandoff = /live handoff|customer support/i.test(topic);

  if (!isLiveHandoff && (!email || !email.includes("@"))) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const referenceId = `AB-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  const mail = await sendSupportInquiryEmail({
    referenceId,
    topic,
    name,
    email,
    message,
  });

  return NextResponse.json(
    {
      ok: true,
      referenceId,
      topic,
      emailSent: mail.sent,
      receivedAt: new Date().toISOString(),
      summary: message
        ? `Received your ${topic} request (${referenceId}).`
        : `Registered your ${topic} inquiry (${referenceId}).`,
    },
    { status: 201 }
  );
}
