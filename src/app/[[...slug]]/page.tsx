import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/sites/bombay-babu/SitePage";
import { findPage, loadPage, pageIndex, routeFromSlug } from "@/lib/bombay-babu/content";

export const dynamicParams = false;

export function generateStaticParams() {
  return pageIndex.map((p) => ({ slug: p.route === "/" ? [] : p.route.split("/").filter(Boolean) }));
}

type Params = { params: Promise<{ slug?: string[] }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const entry = findPage(routeFromSlug((await params).slug));
  if (!entry) return {};
  const page = await loadPage(entry.slug);
  const languages = Object.fromEntries(Object.entries(page.alternates).filter(([k]) => k !== "x-default"));
  return {
    title: page.title,
    description: page.description || undefined,
    alternates: { canonical: page.route, languages },
  };
}

export default async function Page({ params }: Params) {
  const entry = findPage(routeFromSlug((await params).slug));
  if (!entry) notFound();
  const page = await loadPage(entry.slug);
  return <SitePage page={page} />;
}
