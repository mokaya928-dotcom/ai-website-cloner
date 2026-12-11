import { NextResponse } from "next/server";
import { getInfoPageBySlug } from "@/lib/airbnb/pages";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const page = getInfoPageBySlug(slug);

  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  return NextResponse.json({ page });
}
