import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SitePage } from "@/components/sites/bombay-babu/SitePage";
import { findPage, heroSlide, loadPage, pageIndex, routeFromSlug } from "@/lib/bombay-babu/content";
import { isNoIndex, pageDescription, pageImage } from "@/lib/bombay-babu/seo";
import { SITE_NAME, SITE_URL } from "@/lib/bombay-babu/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return pageIndex.map((p) => ({ slug: p.route === "/" ? [] : p.route.split("/").filter(Boolean) }));
}

type Params = { params: Promise<{ slug?: string[] }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const entry = findPage(routeFromSlug((await params).slug));
  if (!entry) return {};
  const page = await loadPage(entry.slug);
  const languages = Object.fromEntries(Object.entries(page.alternates));
  const description = pageDescription(page);
  const image = pageImage(page, heroSlide(page.main));
  return {
    metadataBase: new URL(SITE_URL),
    title: page.title,
    description,
    alternates: { canonical: page.route, languages },
    robots: isNoIndex(page.route) ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: page.title,
      description,
      url: page.route,
      locale: page.lang.replace("-", "_"),
      images: [{ url: image }],
    },
    twitter: { card: "summary_large_image", title: page.title, description, images: [image] },
  };
}

export default async function Page({ params }: Params) {
  const entry = findPage(routeFromSlug((await params).slug));
  if (!entry) notFound();
  const page = await loadPage(entry.slug);
  return <SitePage page={page} slug={entry.slug} />;
}
