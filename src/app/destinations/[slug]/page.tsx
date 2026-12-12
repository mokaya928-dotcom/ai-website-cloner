import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getAllDestinations,
  getDestinationBySlug,
} from "@/lib/airbnb/destinations";
import { DestinationPage } from "@/components/sites/airbnb/DestinationPage";

export function generateStaticParams() {
  return getAllDestinations().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = getDestinationBySlug(slug);
  if (!detail) return { title: "Destination | HavenUSA Stays" };
  return {
    title: `${detail.destination.title} ${detail.destination.subtitle} | HavenUSA Stays`,
    description: `Explore curated USA Superhost stays inspired by ${detail.destination.title}.`,
  };
}

export default async function DestinationRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = getDestinationBySlug(slug);
  if (!detail) notFound();
  return <DestinationPage initialDetail={detail} />;
}
