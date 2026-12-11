import rawListingSections from "@/data/airbnb/listings.json";
import type { ListingSection, NavCategoryId } from "@/types/airbnb";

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
