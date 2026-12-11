import { NextRequest, NextResponse } from "next/server";
import {
  getListingSections,
  isNavCategoryId,
  type MapBounds,
} from "@/lib/airbnb/listings";

function parseBounds(params: URLSearchParams): MapBounds | undefined {
  const north = params.get("north");
  const south = params.get("south");
  const east = params.get("east");
  const west = params.get("west");
  if (!north || !south || !east || !west) return undefined;
  const n = Number(north);
  const s = Number(south);
  const e = Number(east);
  const w = Number(west);
  if ([n, s, e, w].some((v) => Number.isNaN(v))) return undefined;
  return { north: n, south: s, east: e, west: w };
}

async function geocodeUsQuery(
  q: string
): Promise<{ label: string; lat: number; lng: number } | undefined> {
  if (q.length < 2) return undefined;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?countrycodes=us&format=json&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`,
      {
        signal: controller.signal,
        headers: { "User-Agent": "AirbnbUSAClone/1.0 (Next.js App)" },
      }
    );
    if (!res.ok) return undefined;
    const rows = (await res.json()) as {
      display_name: string;
      lat: string;
      lon: string;
      address?: { city?: string; town?: string; village?: string; state?: string };
    }[];
    if (!rows[0]) return undefined;
    const addr = rows[0].address ?? {};
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      rows[0].display_name.split(",")[0]?.trim() ||
      q;
    const label = addr.state ? `${city}, ${addr.state}` : city;
    return { label, lat: Number(rows[0].lat), lng: Number(rows[0].lon) };
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawCategory = searchParams.get("category") ?? "all";
  const query = (searchParams.get("q") ?? "").trim();
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  if (!isNavCategoryId(rawCategory)) {
    return NextResponse.json(
      { error: "Invalid category parameter" },
      { status: 400 }
    );
  }

  const bounds = parseBounds(searchParams);
  const numOrUndef = (k: string) => {
    const v = searchParams.get(k);
    if (!v) return undefined;
    const n = Number(v);
    return Number.isNaN(n) ? undefined : n;
  };
  const minPrice = numOrUndef("minPrice");
  const maxPrice = numOrUndef("maxPrice");
  const bedrooms = numOrUndef("bedrooms");
  const beds = numOrUndef("beds");
  const baths = numOrUndef("baths");
  const guestFavoriteOnly = searchParams.get("guestFavorite") === "true";
  const propertyType = searchParams.get("propertyType") ?? undefined;
  const rawAmenities = searchParams.get("amenities");
  const amenities = rawAmenities
    ? rawAmenities.split(",").map((s) => s.trim()).filter(Boolean)
    : undefined;

  let geoFocus: { label: string; lat: number; lng: number } | undefined;
  if (latParam && lngParam && query) {
    const lat = Number(latParam);
    const lng = Number(lngParam);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      geoFocus = { label: query, lat, lng };
    }
  }

  let sections = getListingSections({
    category: rawCategory,
    query,
    bounds,
    geoFocus,
    minPrice,
    maxPrice,
    bedrooms,
    beds,
    baths,
    guestFavoriteOnly,
    propertyType,
    amenities,
  });

  // If user searched any US town/city/ZIP not in the 16 pre-scraped hubs, geocode it live!
  if (
    sections.length === 0 &&
    query &&
    !bounds &&
    !geoFocus &&
    !minPrice &&
    !maxPrice &&
    !bedrooms &&
    !propertyType
  ) {
    const resolved = await geocodeUsQuery(query);
    if (resolved) {
      sections = getListingSections({
        category: rawCategory,
        query,
        geoFocus: resolved,
      });
    }
  }

  return NextResponse.json({ sections });
}
