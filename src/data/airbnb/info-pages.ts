export type InfoCategory = "Support" | "Hosting" | "HavenUSA Stays" | "Legal";

export interface InfoPageSection {
  title: string;
  body: string;
}

export interface InfoPageData {
  slug: string;
  title: string;
  category: InfoCategory;
  tagline: string;
  description: string;
  highlights: InfoPageSection[];
  faqs: { q: string; a: string }[];
  interactiveMode: "support" | "hosting" | "gift-card" | "general";
}

const CUSTOM_PAGES: Record<string, Partial<InfoPageData>> = {
  "help-center": {
    tagline: "Hi, how can we help?",
    description:
      "Search guides for bookings, cancellations, refunds, safety, and hosting — or submit a direct request to our local backend support desk.",
    interactiveMode: "support",
    highlights: [
      { title: "Managing your reservation", body: "Change dates, update guest counts, or review your check-in instructions anytime before arrival." },
      { title: "Cancellations & refunds", body: "Check your listing's cancellation policy and see instant refund eligibility timelines." },
      { title: "HavenShield protection", body: "Every booking includes free protection against Host cancellations, listing inaccuracies, and check-in issues." },
    ],
  },
  "get-help-with-a-safety-issue": {
    tagline: "24/7 Urgent Safety Assistance",
    description:
      "If you feel unsafe during a stay, contact local emergency services first. Our safety team responds rapidly to urgent reservation and property safety issues.",
    interactiveMode: "support",
  },
  "aircover": {
    tagline: "Every booking includes free protection",
    description:
      "HavenShield for guests provides booking protection, check-in guarantee, get-what-you-booked assurance, and a 24-hour safety line on every USA stay.",
    interactiveMode: "support",
    highlights: [
      { title: "Booking Protection Guarantee", body: "If a Host cancels within 30 days of check-in, we help find a similar or better home or provide a full refund." },
      { title: "Check-In Guarantee", body: "If you can't get into your home and the Host can't resolve it, we'll arrange an equivalent stay for your trip." },
      { title: "Get-What-You-Booked Guarantee", body: "If a key amenity is missing or the space isn't as described, report it within 72 hours for a fix or refund." },
    ],
  },
  "airbnb-your-home": {
    tagline: "You could earn extra income hosting your USA home",
    description:
      "List your spare room, cabin, condo, or villa in minutes. Estimate your potential monthly earnings below and submit your home details directly to our backend.",
    interactiveMode: "hosting",
    highlights: [
      { title: "HavenUSA Setup with a Superhost", body: "Get free one-to-one guidance from an experienced Superhost in your US city from first listing to first guest." },
      { title: "HavenShield for Hosts included", body: "Up to $3M in damage protection and $1M in liability insurance on every booking at no extra cost." },
      { title: "Full pricing & calendar control", body: "Choose your nightly rate, minimum stay, house rules, and exact dates you want to host." },
    ],
  },
  "airbnb-your-hotel": {
    tagline: "Reach millions of travelers with your boutique hotel",
    description:
      "Showcase boutique hotels, B&Bs, and design-forward properties alongside top-rated USA stays with streamlined channel sync.",
    interactiveMode: "hosting",
  },
  "airbnb-your-experience": {
    tagline: "Host an unforgettable local Experience",
    description:
      "Lead food tours, sunset hikes, surf lessons, or private workshops in Los Angeles, New York, Miami, Austin, and beyond.",
    interactiveMode: "hosting",
  },
  "airbnb-your-service": {
    tagline: "Offer high-craft Services to travelers",
    description:
      "Private chefs, photographers, wellness instructors, and concierges can now offer curated services directly to guests.",
    interactiveMode: "hosting",
  },
  "aircover-for-hosts": {
    tagline: "Top-to-bottom protection for Hosts",
    description:
      "Always included, always free. Guest identity verification, reservation screening, $3M damage protection, and $1M liability coverage.",
    interactiveMode: "hosting",
  },
  "gift-cards": {
    tagline: "Give the gift of unforgettable USA stays",
    description:
      "HavenUSA Stays gift cards never expire and can be redeemed toward homes, cabins, beach houses, and experiences across the United States.",
    interactiveMode: "gift-card",
    highlights: [
      { title: "Instant digital delivery", body: "Send by email or text with a custom note for birthdays, weddings, holidays, or thank-yous." },
      { title: "No expiration or fees", body: "Gift card balances never expire and carry zero maintenance or redemption fees." },
      { title: "Works on any USA stay", body: "Redeem toward Beverly Hills villas, Lake Tahoe cabins, Aspen ski condos, and more." },
    ],
  },
  "2026-summer-release": {
    tagline: "Introducing the 2026 Summer Release",
    description:
      "Discover refreshed Homes, Hotels, Experiences, and Services navigation, smarter destination search, and transparent all-in pricing.",
    interactiveMode: "general",
  },
  "privacy": {
    category: "Legal",
    tagline: "Privacy Policy",
    description:
      "Learn how your search preferences, saved wishlists, and trip inquiries are handled in this local application.",
    interactiveMode: "general",
  },
  "terms": {
    category: "Legal",
    tagline: "Terms of Service",
    description:
      "Overview of booking terms, cancellation policies, host standards, and platform guidelines.",
    interactiveMode: "general",
  },
  "privacy-choices": {
    category: "Legal",
    tagline: "Your Privacy Choices",
    description:
      "Manage cookie preferences, analytics opt-out controls, and personalization settings.",
    interactiveMode: "general",
  },
  "mobile-app": {
    category: "HavenUSA Stays",
    tagline: "Get the HavenUSA App",
    description:
      "Explore curated USA homes, message hosts in real time, and access offline check-in instructions from iOS and Android.",
    interactiveMode: "general",
  },
};

export function getCustomInfoOverride(slug: string): Partial<InfoPageData> | undefined {
  return CUSTOM_PAGES[slug];
}
