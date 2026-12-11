import { NextRequest, NextResponse } from "next/server";
import { getListingSections, isNavCategoryId } from "@/lib/airbnb/listings";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawCategory = searchParams.get("category") ?? "all";
  const query = searchParams.get("q") ?? "";

  if (!isNavCategoryId(rawCategory)) {
    return NextResponse.json(
      { error: "Invalid category parameter" },
      { status: 400 }
    );
  }

  const sections = getListingSections({
    category: rawCategory,
    query,
  });

  return NextResponse.json({ sections });
}
