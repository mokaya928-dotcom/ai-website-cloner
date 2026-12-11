import { NextResponse } from "next/server";
import {
  generateAiSupportReply,
  type ChatHistoryItem,
} from "@/lib/airbnb/aiSupport";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      message?: string;
      pathname?: string;
      history?: ChatHistoryItem[];
      guestName?: string;
      guestEmail?: string;
    };

    const message = body.message?.trim() ?? "";
    if (!message) {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 }
      );
    }

    const result = generateAiSupportReply({
      message,
      pathname: body.pathname,
      history: Array.isArray(body.history) ? body.history.slice(-10) : [],
      guestName: body.guestName,
      guestEmail: body.guestEmail,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Unable to process chat message." },
      { status: 500 }
    );
  }
}
