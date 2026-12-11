import rawListingSections from "@/data/airbnb/listings.json";
import type {
  ListingItem,
  ListingSection,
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

const LISTING_SECTIONS: ListingSection[] = rawListingSections.map((section) => ({
  ...section,
  categories: section.categories.filter(isNavCategoryId),
}));

export interface ListingFilterOptions {
  category?: NavCategoryId;
  query?: string;
}

/**
 * Queries the Airbnb listing dataset by category and optional search text.
 */
export function getListingSections(
  options: ListingFilterOptions = {}
): ListingSection[] {
  const category = options.category ?? "all";
  const query = options.query?.trim().toLowerCase() ?? "";

  const byCategory =
    category === "all"
      ? LISTING_SECTIONS
      : LISTING_SECTIONS.filter((sec) => sec.categories.includes(category));

  if (!query) {
    return byCategory;
  }

  return byCategory
    .map((sec) => {
      if (sec.heading.toLowerCase().includes(query)) {
        return sec;
      }

      const matchingListings = sec.listings.filter((listing) =>
        listing.title.toLowerCase().includes(query)
      );

      if (matchingListings.length === 0) {
        return null;
      }

      return { ...sec, listings: matchingListings };
    })
    .filter((sec): sec is ListingSection => sec !== null);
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
  if (lower.includes("los angeles") || lower.includes("lake tahoe") || lower.includes("homewood") || lower.includes("carnelian")) {
    state = "California, United States";
  } else if (lower.includes("new york") || lower.includes("bronx")) {
    state = "New York, United States";
  } else if (lower.includes("miami") || lower.includes("beach")) {
    state = "Florida, United States";
  } else if (lower.includes("austin") || lower.includes("manor")) {
    state = "Texas, United States";
  } else if (lower.includes("nashville") || lower.includes("midtown")) {
    state = "Tennessee, United States";
  } else if (lower.includes("scottsdale") || lower.includes("tempe") || lower.includes("phoenix")) {
    state = "Arizona, United States";
  } else if (lower.includes("aspen") || lower.includes("snowmass") || lower.includes("carbondale") || lower.includes("leadville")) {
    state = "Colorado, United States";
  }

  return { city, country: state, propertyType };
}

export function getAllListingIds(): string[] {
  return LISTING_SECTIONS.flatMap((s) => s.listings.map((l) => l.id));
}

export function getAllSectionIds(): string[] {
  return LISTING_SECTIONS.map((s) => s.id);
}

export function getSectionById(sectionId: string): ListingSection | null {
  return LISTING_SECTIONS.find((s) => s.id === sectionId) ?? null;
}

export function getRelatedListings(roomId: string, sectionId: string): ListingItem[] {
  const sec = getSectionById(sectionId);
  if (!sec) return [];
  return sec.listings.filter((l) => l.id !== roomId).slice(0, 6);
}

export function getRoomById(id: string): RoomDetail | null {
  for (const section of LISTING_SECTIONS) {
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
