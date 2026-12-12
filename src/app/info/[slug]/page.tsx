import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getAllInfoPages, getInfoPageBySlug } from "@/lib/airbnb/pages";
import { InfoPage } from "@/components/sites/airbnb/InfoPage";

export function generateStaticParams() {
  return getAllInfoPages().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getInfoPageBySlug(slug);
  if (!page) return { title: "HavenUSA Stays" };
  return {
    title: `${page.title} | HavenUSA Stays`,
    description: page.description,
  };
}

export default async function InfoPageRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getInfoPageBySlug(slug);
  if (!page) notFound();
  return <InfoPage page={page} />;
}
