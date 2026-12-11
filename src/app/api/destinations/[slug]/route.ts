import { NextResponse } from "next/server";
import { getDestinationBySlug } from "@/lib/airbnb/destinations";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const detail = getDestinationBySlug(slug);

  if (!detail) {
    return NextResponse.json(
      { error: "Destination not found" },
      { status: 404 }
    );
  }

  return NextResponse.json(detail);
}
