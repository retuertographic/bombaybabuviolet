import type { MetadataRoute } from "next";
import { loadPage, pageIndex } from "@/lib/bombay-babu/content";
import { isNoIndex } from "@/lib/bombay-babu/seo";
import { absoluteUrl } from "@/lib/bombay-babu/site";

export const dynamic = "force-static";

/** Every indexable page, with its language versions (hreflang) as on the source site. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = pageIndex.filter((p) => !isNoIndex(p.route));
  return Promise.all(
    entries.map(async (p) => {
      const page = await loadPage(p.slug);
      const languages = Object.fromEntries(Object.entries(page.alternates).map(([k, v]) => [k, absoluteUrl(v)]));
      return {
        url: absoluteUrl(p.route),
        changeFrequency: "weekly" as const,
        priority: p.route === "/" || p.route === "/es/" ? 1 : /restaurant|menu|reserv/.test(p.route) ? 0.8 : 0.5,
        alternates: Object.keys(languages).length ? { languages } : undefined,
      };
    }),
  );
}
