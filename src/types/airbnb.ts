export type NavCategoryId =
  | "all"
  | "homes"
  | "hotels"
  | "experiences"
  | "services";

export interface NavCategory {
  id: NavCategoryId;
  label: string;
  icon: string;
  activeIcon?: string;
}

export interface ListingItem {
  id: string;
  title: string;
  priceKes: number;
  nights: string;
  rating: string;
  isGuestFavorite: boolean;
  image: string;
  href: string;
}

export interface ListingSection {
  id: string;
  heading: string;
  href: string;
  categories: NavCategoryId[];
  listings: ListingItem[];
}

export interface SuggestedDestination {
  id: string;
  name: string;
  subtitle: string;
  icon: string;
  query: string;
}

export interface InspirationLink {
  title: string;
  subtitle: string;
  href: string;
}

export interface InspirationTab {
  id: string;
  label: string;
  items: InspirationLink[];
}

export interface FooterColumn {
  heading: string;
  links: { label: string; href: string }[];
}

export interface CurrencyOption {
  code: "KES" | "USD" | "EUR" | "GBP";
  name: string;
  symbol: string;
  rateFromKes: number;
}
