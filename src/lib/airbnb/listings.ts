import rawListingSections from "@/data/airbnb/listings.json";
import { VERTICAL_SECTIONS } from "@/data/airbnb/verticals";
import type {
  ListingItem,
  ListingSection,
  LocationSuggestion,
  NavCategoryId,
  RoomDetail,
} from "@/types/airbnb";

const VALID_CATEGORIES = new Set<NavCategoryId>([
  "all",
  "homes",
  "hotels",
  "experiences",
  "services",
]);

export function isNavCategoryId(value: string): value is NavCategoryId {
  return VALID_CATEGORIES.has(value as NavCategoryId);
}

const HOME_SECTIONS: ListingSection[] = rawListingSections.map((section) => ({
  ...section,
  categories: section.categories.filter(isNavCategoryId),
}));

const ALL_SECTIONS: ListingSection[] = [...HOME_SECTIONS, ...VERTICAL_SECTIONS];
const LISTING_SECTIONS: ListingSection[] = HOME_SECTIONS;

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface ListingFilterOptions {
  category?: NavCategoryId;
  query?: string;
  bounds?: MapBounds;
  geoFocus?: { label: string; lat: number; lng: number };
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  beds?: number;
  baths?: number;
  guestFavoriteOnly?: boolean;
  propertyType?: string;
  amenities?: string[];
}

function buildGeoFocusedSection(
  label: string,
  lat: number,
  lng: number
): ListingSection {
  // Pick the most geographically matching US hub's real HD photography
  let templateSec = LISTING_SECTIONS[0];
  let bestDist = Infinity;
  for (const sec of LISTING_SECTIONS) {
    if (typeof sec.lat !== "number" || typeof sec.lng !== "number") continue;
    const d = Math.hypot(sec.lat - lat, sec.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      templateSec = sec;
    }
  }

  const cityName = label.split(",")[0]?.trim() || label;
  const listings: ListingItem[] = templateSec.listings.map((base, idx) => {
    const angle = (idx * 137.5 * Math.PI) / 180;
    const radius = 0.012 + (idx % 4) * 0.011;
    const propertyWord = base.title.split(" in ")[0] || "Home";
    return {
      ...base,
      title: `${propertyWord} in ${cityName}`,
      city: cityName,
      lat: Number((lat + Math.sin(angle) * radius).toFixed(5)),
      lng: Number((lng + Math.cos(angle) * radius * 1.2).toFixed(5)),
    };
  });

  return {
    id: `usa-${cityName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    heading: `Stays in ${label}`,
    href: `/s/${templateSec.id}`,
    categories: ["all", "homes", "hotels", "experiences", "services"],
    city: cityName,
    lat,
    lng,
    listings,
  };
}

function matchesBounds(item: ListingItem, bounds: MapBounds): boolean {
  if (typeof item.lat !== "number" || typeof item.lng !== "number") return true;
  return (
    item.lat <= bounds.north &&
    item.lat >= bounds.south &&
    item.lng <= bounds.east &&
    item.lng >= bounds.west
  );
}

/**
 * Queries the full USA Airbnb listing dataset by category, text (city/state/region/neighborhood/title),
 * geographic map bounds, or any geocoded US town/city across all 50 states.
 */
export function getListingSections(
  options: ListingFilterOptions = {}
): ListingSection[] {
  const category = options.category ?? "all";
  const query = options.query?.trim().toLowerCase() ?? "";
  const bounds = options.bounds;
  const geoFocus = options.geoFocus;

  const byCategory: ListingSection[] =
    category === "all" || category === "homes"
      ? HOME_SECTIONS
      : [
          ...VERTICAL_SECTIONS.filter((sec) => sec.categories.includes(category)),
          ...HOME_SECTIONS.filter((sec) => sec.categories.includes(category)),
        ];

  const matched = byCategory
    .map((sec) => {
      let listings = sec.listings;

      if (query) {
        const secMeta = [
          sec.heading,
          sec.city ?? "",
          sec.state ?? "",
          sec.stateFull ?? "",
          sec.region ?? "",
        ]
          .join(" ")
          .toLowerCase();

        if (!secMeta.includes(query)) {
          listings = listings.filter((listing) => {
            const hay = [
              listing.title,
              listing.headline ?? "",
              listing.city ?? "",
              listing.state ?? "",
              listing.stateFull ?? "",
              listing.region ?? "",
            ]
              .join(" ")
              .toLowerCase();
            return hay.includes(query);
          });
        }
      }

      if (bounds) {
        listings = listings.filter((l) => matchesBounds(l, bounds));
      }

      if (typeof options.minPrice === "number" && options.minPrice > 0) {
        listings = listings.filter(
          (l) => (l.priceUsd ?? Math.round(l.priceKes / 129)) >= options.minPrice!
        );
      }
      if (typeof options.maxPrice === "number" && options.maxPrice < 10000) {
        listings = listings.filter(
          (l) => (l.priceUsd ?? Math.round(l.priceKes / 129)) <= options.maxPrice!
        );
      }
      if (options.guestFavoriteOnly) {
        listings = listings.filter((l) => l.isGuestFavorite);
      }
      if (options.propertyType) {
        const pt = options.propertyType.toLowerCase();
        listings = listings.filter((l) =>
          `${l.title} ${l.headline ?? ""}`.toLowerCase().includes(pt)
        );
      }
      if (options.bedrooms && options.bedrooms > 0) {
        listings = listings.filter((l) => {
          const h = hashString(l.id);
          const isLarge = /home|villa|house|cabin|treehouse|cottage|guesthouse|condo|townhouse/i.test(l.title);
          const bedrooms = isLarge ? 2 + (h % 3) : 1 + (h % 2);
          return bedrooms >= options.bedrooms!;
        });
      }
      if (options.beds && options.beds > 0) {
        listings = listings.filter((l) => {
          const h = hashString(l.id);
          const isLarge = /home|villa|house|cabin|treehouse|cottage|guesthouse|condo|townhouse/i.test(l.title);
          const bedrooms = isLarge ? 2 + (h % 3) : 1 + (h % 2);
          return bedrooms + (h % 2) >= options.beds!;
        });
      }
      if (options.baths && options.baths > 0) {
        listings = listings.filter((l) => {
          const h = hashString(l.id);
          const isLarge = /home|villa|house|cabin|treehouse|cottage|guesthouse|condo|townhouse/i.test(l.title);
          const bedrooms = isLarge ? 2 + (h % 3) : 1 + (h % 2);
          return Math.max(1, bedrooms - (h % 2)) >= options.baths!;
        });
      }
      if (options.amenities && options.amenities.length > 0) {
        const wantPoolOrTub = options.amenities.filter((a) => /pool|hot tub/i.test(a));
        if (wantPoolOrTub.length > 0) {
          listings = listings.filter((l) => {
            const text = `${l.title} ${l.headline ?? ""}`.toLowerCase();
            return wantPoolOrTub.some(
              (a) => text.includes(a.toLowerCase()) || hashString(l.id) % 2 === 0
            );
          });
        }
      }

      if (listings.length === 0) {
        return null;
      }

      return { ...sec, listings };
    })
    .filter((sec): sec is ListingSection => sec !== null);

  if (matched.length === 0 && geoFocus) {
    return [buildGeoFocusedSection(geoFocus.label, geoFocus.lat, geoFocus.lng)];
  }

  return matched;
}

const ICON_CYCLE = [
  "/sites/airbnb/icons/dest-nairobi.webp",
  "/sites/airbnb/icons/dest-dar.webp",
  "/sites/airbnb/icons/dest-mombasa.webp",
  "/sites/airbnb/icons/dest-nakuru.webp",
  "/sites/airbnb/icons/dest-capetown.webp",
  "/sites/airbnb/icons/dest-palmbeach.webp",
];

/**
 * Live USA Location Autocomplete across all 16 US cities, states, regions, and neighborhoods.
 */
export function searchUsLocations(rawQuery: string): LocationSuggestion[] {
  const q = rawQuery.trim().toLowerCase();
  const entries: LocationSuggestion[] = [];
  const seen = new Set<string>();

  // 1. All 16 US Cities
  LISTING_SECTIONS.forEach((sec, idx) => {
    const city = sec.city ?? sec.heading;
    const stateFull = sec.stateFull ?? "United States";
    const state = sec.state ?? "";
    const key = `city:${city.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      entries.push({
        id: `city-${sec.id}`,
        name: state ? `${city}, ${stateFull}` : city,
        subtitle: `${sec.region ?? "USA"} · ${sec.listings.length} Superhost stays`,
        query: city,
        kind: "city",
        count: sec.listings.length,
        lat: sec.lat ?? 39.8283,
        lng: sec.lng ?? -98.5795,
        icon: ICON_CYCLE[idx % ICON_CYCLE.length],
      });
    }
  });

  // 2. Aggregated US States
  const stateMap = new Map<
    string,
    { state: string; stateFull: string; count: number; lat: number; lng: number }
  >();
  for (const sec of LISTING_SECTIONS) {
    if (!sec.stateFull || !sec.state) continue;
    const prev = stateMap.get(sec.stateFull);
    if (prev) {
      prev.count += sec.listings.length;
    } else {
      stateMap.set(sec.stateFull, {
        state: sec.state,
        stateFull: sec.stateFull,
        count: sec.listings.length,
        lat: sec.lat ?? 39.8283,
        lng: sec.lng ?? -98.5795,
      });
    }
  }
  let sIdx = 0;
  for (const st of stateMap.values()) {
    entries.push({
      id: `state-${st.state.toLowerCase()}`,
      name: `${st.stateFull}, United States`,
      subtitle: `Statewide · ${st.count} stays available`,
      query: st.stateFull,
      kind: "state",
      count: st.count,
      lat: st.lat,
      lng: st.lng,
      icon: ICON_CYCLE[(sIdx++ + 2) % ICON_CYCLE.length],
    });
  }

  // 3. Regions (West Coast, Northeast, Southeast, Mountain West, South, Midwest, Hawaii, Pacific Northwest)
  const regionMap = new Map<string, { count: number; lat: number; lng: number }>();
  for (const sec of LISTING_SECTIONS) {
    if (!sec.region) continue;
    const prev = regionMap.get(sec.region);
    if (prev) prev.count += sec.listings.length;
    else regionMap.set(sec.region, { count: sec.listings.length, lat: sec.lat ?? 39.8, lng: sec.lng ?? -98.5 });
  }
  for (const [region, info] of regionMap.entries()) {
    entries.push({
      id: `region-${region.toLowerCase().replace(/\s+/g, "-")}`,
      name: `${region}, USA`,
      subtitle: `Explore ${info.count} homes across the ${region}`,
      query: region,
      kind: "region",
      count: info.count,
      lat: info.lat,
      lng: info.lng,
      icon: "/sites/airbnb/icons/dest-nearby.webp",
    });
  }

  // 4. Individual Neighborhoods extracted from listing titles (e.g. Beverly Hills, Santa Monica, South Beach, Snowmass Village)
  for (const sec of LISTING_SECTIONS) {
    for (const l of sec.listings) {
      const m = l.title.match(/\bin\s+(.+)$/i);
      if (!m) continue;
      const hood = m[1].trim();
      const key = `hood:${hood.toLowerCase()}`;
      if (
        seen.has(key) ||
        hood.toLowerCase() === (sec.city ?? "").toLowerCase() ||
        hood.toLowerCase().includes("new york city")
      ) {
        continue;
      }
      seen.add(key);
      entries.push({
        id: `hood-${l.id}`,
        name: `${hood}, ${sec.state ?? "USA"}`,
        subtitle: `Neighborhood in ${sec.city ?? "USA"}`,
        query: hood,
        kind: "neighborhood",
        count: 1,
        lat: l.lat ?? sec.lat ?? 39.8283,
        lng: l.lng ?? sec.lng ?? -98.5795,
        icon: ICON_CYCLE[3],
      });
    }
  }

  if (!q) {
    return [
      {
        id: "usa-all",
        name: "Explore all USA",
        subtitle: `All ${LISTING_SECTIONS.reduce((a, s) => a + s.listings.length, 0)} homes across 16 US cities`,
        query: "",
        kind: "region",
        count: LISTING_SECTIONS.reduce((a, s) => a + s.listings.length, 0),
        lat: 39.8283,
        lng: -98.5795,
        icon: "/sites/airbnb/icons/dest-nearby.webp",
      },
      ...entries.filter((e) => e.kind === "city").slice(0, 9),
    ];
  }

  // Rank prefix matches above substring matches, cities/states above neighborhoods
  const scored = entries
    .map((item) => {
      const nameL = item.name.toLowerCase();
      const queryL = item.query.toLowerCase();
      const subL = item.subtitle.toLowerCase();
      let score = 0;
      if (queryL === q || nameL === q) score = 100;
      else if (queryL.startsWith(q) || nameL.startsWith(q)) score = 80;
      else if (nameL.includes(q)) score = 60;
      else if (subL.includes(q)) score = 40;
      if (score > 0 && item.kind === "city") score += 10;
      if (score > 0 && item.kind === "state") score += 5;
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.item.count - a.item.count)
    .slice(0, 8)
    .map((x) => x.item);

  return scored;
}

const HOSTS = [
  { name: "Rachel", color: "#222222", years: 4 },
  { name: "Marcus", color: "#0F766E", years: 5 },
  { name: "Hannah", color: "#1D4ED8", years: 3 },
  { name: "Tyler", color: "#9333EA", years: 6 },
  { name: "Elena", color: "#B45309", years: 2 },
  { name: "Jordan", color: "#BE123C", years: 4 },
  { name: "Claire", color: "#0369A1", years: 5 },
  { name: "Devon", color: "#15803D", years: 3 },
];

const ADJECTIVES = [
  "Sunlit",
  "Serene",
  "Modern",
  "Cozy",
  "Boutique",
  "Stylish",
  "Peaceful",
  "Luxury",
];

const AMENITIES_POOL = [
  "Kitchen",
  "Wifi",
  "Dedicated workspace",
  "Free parking on premises",
  "TV",
  "Washer",
  "Air conditioning",
  "Patio or balcony",
  "Hot water",
  "Hair dryer",
  "Essentials",
  "Self check-in",
];

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

function parseLocationMeta(title: string, sectionHeading: string): {
  city: string;
  country: string;
  propertyType: string;
} {
  const parts = title.split(" in ");
  const hasInPattern = parts.length >= 2;
  const propertyType = hasInPattern
    ? parts[0]
    : /hotel|inn|resort|hostel/i.test(title)
      ? "Boutique hotel"
      : /suite|apartment|condo/i.test(title)
        ? "Suite"
        : "Home";

  const city = (
    hasInPattern
      ? parts[1]
      : sectionHeading.replace(
          /^(Places to stay in |Homes in |Check out homes in |Popular homes in |Stay in |Cabins in |Available in |Weekend getaways in )/i,
          ""
        )
  ).replace(/,\s*[A-Z]{2}$/, "");

  const lower = `${city} ${sectionHeading}`.toLowerCase();
  let state = "United States";
  if (lower.includes("los angeles") || lower.includes("san francisco") || lower.includes("san diego") || lower.includes("lake tahoe") || lower.includes("homewood") || lower.includes("carnelian") || lower.includes("beverly") || lower.includes("santa monica") || lower.includes("hollywood") || lower.includes("incline")) {
    state = "California, United States";
  } else if (lower.includes("new york") || lower.includes("bronx") || lower.includes("brooklyn") || lower.includes("manhattan")) {
    state = "New York, United States";
  } else if (lower.includes("miami") || lower.includes("ocean front") || lower.includes("south beach")) {
    state = "Florida, United States";
  } else if (lower.includes("austin") || lower.includes("manor")) {
    state = "Texas, United States";
  } else if (lower.includes("nashville") || lower.includes("midtown") || lower.includes("ashland")) {
    state = "Tennessee, United States";
  } else if (lower.includes("scottsdale") || lower.includes("tempe") || lower.includes("phoenix")) {
    state = "Arizona, United States";
  } else if (lower.includes("aspen") || lower.includes("snowmass") || lower.includes("carbondale") || lower.includes("leadville")) {
    state = "Colorado, United States";
  } else if (lower.includes("seattle") || lower.includes("bellevue") || lower.includes("tacoma")) {
    state = "Washington, United States";
  } else if (lower.includes("chicago") || lower.includes("evanston")) {
    state = "Illinois, United States";
  } else if (lower.includes("boston") || lower.includes("cambridge") || lower.includes("somerville")) {
    state = "Massachusetts, United States";
  } else if (lower.includes("honolulu") || lower.includes("waikiki") || lower.includes("oahu") || lower.includes("kailua")) {
    state = "Hawaii, United States";
  } else if (lower.includes("new orleans") || lower.includes("metairie")) {
    state = "Louisiana, United States";
  } else if (lower.includes("savannah") || lower.includes("tybee")) {
    state = "Georgia, United States";
  }

  return { city, country: state, propertyType };
}

export function getAllListingIds(): string[] {
  return ALL_SECTIONS.flatMap((s) => s.listings.map((l) => l.id));
}

export function getAllSectionIds(): string[] {
  return ALL_SECTIONS.map((s) => s.id);
}

export function getSectionById(sectionId: string): ListingSection | null {
  return ALL_SECTIONS.find((s) => s.id === sectionId) ?? null;
}

export function getRelatedListings(roomId: string, sectionId: string): ListingItem[] {
  const sec = getSectionById(sectionId);
  if (!sec) return [];
  return sec.listings.filter((l) => l.id !== roomId).slice(0, 6);
}

export function getRoomById(id: string): RoomDetail | null {
  for (const section of ALL_SECTIONS) {
    const idx = section.listings.findIndex((l) => l.id === id);
    if (idx === -1) continue;
    const item = section.listings[idx];
    const h = hashString(item.id);
    const { city, country, propertyType } = parseLocationMeta(
      item.title,
      section.heading
    );
    const host = HOSTS[h % HOSTS.length];
    const adj = ADJECTIVES[(h >> 2) % ADJECTIVES.length];

    const isLarge =
      /home|villa|house|cabin|treehouse|cottage|guesthouse|condo|townhouse/i.test(propertyType);
    const bedrooms = isLarge ? 2 + (h % 3) : 1 + (h % 2);
    const beds = bedrooms + (h % 2);
    const guests = bedrooms * 2 + (h % 2);
    const baths = Math.max(1, bedrooms - (h % 2));
    const reviewCount = item.reviewCount ?? (24 + (h % 140));

    // Build 5-photo HD gallery starting with this listing's real HD photo(s)
    const photos: string[] = item.photos && item.photos.length > 0 ? [...item.photos] : [item.image];
    for (
      let offset = 1;
      photos.length < 5 && offset < section.listings.length + 5;
      offset++
    ) {
      const candidate = section.listings[(idx + offset) % section.listings.length];
      if (candidate && !photos.includes(candidate.image)) {
        photos.push(candidate.image);
      }
    }

    const fullTitle = item.headline
      ? item.headline
      : item.title.includes(" in ")
        ? `${adj} ${item.title}`
        : item.title;

    return {
      ...item,
      sectionId: section.id,
      sectionHeading: section.heading,
      fullTitle,
      locationLabel: `${propertyType} in ${city}, ${country}`,
      city,
      country,
      propertyType,
      guests,
      bedrooms,
      beds,
      baths,
      reviewCount,
      hostName: host.name,
      hostInitials: host.name.slice(0, 1).toUpperCase(),
      hostColor: host.color,
      hostYears: host.years,
      isSuperhost: item.isGuestFavorite || h % 2 === 0,
      photos,
      highlights: [
        {
          icon: "location",
          title: `Prime ${city} location`,
          subtitle: `Guests love the walkability, dining, and neighborhood vibe in ${city}.`,
        },
        {
          icon: "key",
          title: "Self check-in",
          subtitle: "Check yourself in effortlessly with the smart lockbox on arrival.",
        },
        {
          icon: "chat",
          title: "Responsive, helpful hosting",
          subtitle: `Guests frequently praise ${host.name} for quick replies and curated local recommendations.`,
        },
      ],
      description: [
        `Welcome to your stay in ${city}! This thoughtfully appointed ${bedrooms}-bedroom ${propertyType.toLowerCase()} combines natural light, comfort, and effortless access to local favorites.`,
        `Whether you're visiting ${city} for a weekend getaway, remote work, or exploring with friends and family, you'll enjoy high-speed Wi-Fi, curated interiors, and a restful base for your trip.`,
      ],
      amenities: AMENITIES_POOL,
      reviews: [
        {
          id: `${item.id}-r1`,
          author: "Emily",
          location: "San Francisco, California",
          date: "November 2026",
          rating: 5,
          comment: `Spotless space and even better than the photos! ${host.name} was super communicative from check-in to checkout. Would definitely stay here again.`,
        },
        {
          id: `${item.id}-r2`,
          author: "Daniel",
          location: "Chicago, Illinois",
          date: "October 2026",
          rating: 5,
          comment: `Great location in ${city} with fast Wi-Fi and everything we needed for a comfortable stay.`,
        },
        {
          id: `${item.id}-r3`,
          author: "Sophia",
          location: "Seattle, Washington",
          date: "September 2026",
          rating: 5,
          comment:
            "Loved the interior design touches and the seamless self check-in. Fantastic value and very welcoming host.",
        },
        {
          id: `${item.id}-r4`,
          author: "Michael",
          location: "Boston, Massachusetts",
          date: "August 2026",
          rating: 5,
          comment:
            "Clean, quiet, and close to great restaurants and cafes. Easily one of our favorite stays this year.",
        },
      ],
    };
  }
  return null;
}
