import { FOOTER_COLUMNS } from "@/data/airbnb/catalog";
import {
  getCustomInfoOverride,
  type InfoCategory,
  type InfoPageData,
} from "@/data/airbnb/info-pages";

const EXTRA_SLUGS: { slug: string; title: string; category: InfoCategory }[] = [
  { slug: "privacy", title: "Privacy", category: "Legal" },
  { slug: "terms", title: "Terms", category: "Legal" },
  { slug: "privacy-choices", title: "Your Privacy Choices", category: "Legal" },
  { slug: "mobile-app", title: "HavenUSA Mobile App", category: "HavenUSA Stays" },
];

export function getAllInfoPages(): InfoPageData[] {
  const entries: { slug: string; title: string; category: InfoCategory }[] = [];
  const seen = new Set<string>();

  for (const col of FOOTER_COLUMNS) {
    const category = col.heading as InfoCategory;
    for (const link of col.links) {
      const slug = link.href.replace(/^\/info\//, "");
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      entries.push({ slug, title: link.label, category });
    }
  }

  for (const extra of EXTRA_SLUGS) {
    if (!seen.has(extra.slug)) {
      seen.add(extra.slug);
      entries.push(extra);
    }
  }

  return entries.map(({ slug, title, category }) => {
    const custom = getCustomInfoOverride(slug);
    const effectiveCategory = custom?.category ?? category;
    const defaultMode: InfoPageData["interactiveMode"] =
      effectiveCategory === "Hosting"
        ? "hosting"
        : effectiveCategory === "Support"
          ? "support"
          : "general";

    return {
      slug,
      title: custom?.title ?? title,
      category: effectiveCategory,
      tagline: custom?.tagline ?? `${title} — Everything you need to know`,
      description:
        custom?.description ??
        `Explore official guidance, policies, and tools for ${title} directly inside our platform without leaving the app.`,
      interactiveMode: custom?.interactiveMode ?? defaultMode,
      highlights: custom?.highlights ?? [
        {
          title: "Built-in coverage & clarity",
          body: `Clear, transparent policies and step-by-step tools tailored for ${title.toLowerCase()}.`,
        },
        {
          title: "USA-wide support",
          body: "Dedicated resources for guests and Superhosts across Los Angeles, New York, Miami Beach, Lake Tahoe, Austin, Nashville, Scottsdale, and Aspen.",
        },
        {
          title: "Direct backend assistance",
          body: "Submit questions or requests directly through our integrated backend form below for immediate confirmation.",
        },
      ],
      faqs: custom?.faqs ?? [
        {
          q: `How does ${title} work on this platform?`,
          a: `All ${title.toLowerCase()} details, policies, and interactive requests are served directly by our local Next.js API backend.`,
        },
        {
          q: "Can I contact support or submit an inquiry here?",
          a: "Yes — use the interactive form below to submit a request and receive an instant backend confirmation reference.",
        },
      ],
    };
  });
}

export function getInfoPageBySlug(slug: string): InfoPageData | null {
  return getAllInfoPages().find((p) => p.slug === slug) ?? null;
}
