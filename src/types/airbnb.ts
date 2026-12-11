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
  headline?: string;
  priceUsd?: number;
  priceKes: number;
  nights: string;
  rating: string;
  reviewCount?: number;
  isGuestFavorite: boolean;
  image: string;
  photos?: string[];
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

export interface RoomReview {
  id: string;
  author: string;
  location: string;
  date: string;
  rating: number;
  comment: string;
}

export interface RoomHighlight {
  icon: "location" | "key" | "chat" | "sparkle";
  title: string;
  subtitle: string;
}

export interface RoomDetail extends ListingItem {
  sectionId: string;
  sectionHeading: string;
  fullTitle: string;
  locationLabel: string;
  city: string;
  country: string;
  propertyType: string;
  guests: number;
  bedrooms: number;
  beds: number;
  baths: number;
  reviewCount: number;
  hostName: string;
  hostInitials: string;
  hostColor: string;
  hostYears: number;
  isSuperhost: boolean;
  photos: string[];
  highlights: RoomHighlight[];
  description: string[];
  amenities: string[];
  reviews: RoomReview[];
}
