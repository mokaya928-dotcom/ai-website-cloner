import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAllSectionIds, getSectionById } from "@/lib/airbnb/listings";
import { CollectionPage } from "@/components/sites/airbnb/CollectionPage";

export function generateStaticParams() {
  return getAllSectionIds().map((sectionId) => ({ sectionId }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ sectionId: string }>;
}): Promise<Metadata> {
  const { sectionId } = await params;
  const section = getSectionById(sectionId);
  if (!section) {
    return { title: "Stays | HavenUSA Stays" };
  }
  return {
    title: `${section.heading} | HavenUSA Stays`,
    description: `Browse ${section.listings.length} stays in ${section.heading}.`,
  };
}

export default async function SectionCollectionRoute({
  params,
}: {
  params: Promise<{ sectionId: string }>;
}) {
  const { sectionId } = await params;
  const section = getSectionById(sectionId);
  if (!section) {
    notFound();
  }
  return <CollectionPage section={section} />;
}
