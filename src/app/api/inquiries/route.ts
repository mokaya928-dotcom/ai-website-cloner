import { NextRequest, NextResponse } from "next/server";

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
  const email = body.email?.trim() || "";
  const message = body.message?.trim() || "";

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const referenceId = `AB-${Date.now().toString(36).toUpperCase().slice(-6)}`;

  return NextResponse.json(
    {
      ok: true,
      referenceId,
      topic,
      receivedAt: new Date().toISOString(),
      summary: message
        ? `Received your ${topic} request (${referenceId}).`
        : `Registered your ${topic} inquiry (${referenceId}).`,
    },
    { status: 201 }
  );
}
