import { isWidget, type PageRecord, type TreeNode } from "./types";
import { absoluteUrl, MAIN_PHONE, RESTAURANTS, SITE_DESCRIPTION, SITE_NAME, SITE_URL, type Restaurant } from "./site";

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&rsquo;|&#8217;/g, "’")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-z]+;/g, " ");

/** Visible text of the page content, in document order, one entry per widget. */
function widgetTexts(node: TreeNode | null, out: string[] = []): string[] {
  if (!node || typeof node === "string") return out;
  if (isWidget(node)) {
    const text = decode((node.html ?? "").replace(/<(script|style|svg)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    if (text) out.push(text);
    return out;
  }
  for (const c of node.c) widgetTexts(c, out);
  return out;
}

/** The source's meta description, or the first real paragraph of the page (most pages had none). */
export function pageDescription(page: PageRecord): string {
  if (page.description) return page.description;
  const para = widgetTexts(page.main).find((t) => t.length >= 70 && !/^(©|copyright)/i.test(t));
  const text = para ?? SITE_DESCRIPTION;
  if (text.length <= 158) return text;
  const cut = text.slice(0, 155);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "") + "…";
}

/** First large image of the page (slideshow or <img>), for Open Graph. */
export function pageImage(page: PageRecord, hero: string | null): string {
  if (hero) return hero;
  const json = JSON.stringify(page.main ?? "");
  const m = json.match(/\/sites\/bombay-babu\/wp-content\/uploads\/[^"\\]+?\.(?:webp|jpe?g|png)/);
  return m ? m[0] : "/sites/bombay-babu/wp-content/uploads/2022/03/BOMBAY_BABOO27-opt.webp";
}

/** Utility pages that should not appear in search results. */
export const isNoIndex = (route: string) => /thank-you-for-your-booking|stop-sms|event-countdown/.test(route);

const ORG_ID = `${SITE_URL}/#organization`;

function postalAddress(r: Restaurant) {
  return {
    "@type": "PostalAddress",
    streetAddress: r.street,
    postalCode: r.postalCode,
    addressLocality: r.locality,
    addressRegion: "Santa Cruz de Tenerife",
    addressCountry: "ES",
  };
}

function restaurantNode(r: Restaurant, es: boolean) {
  return {
    "@type": "Restaurant",
    "@id": absoluteUrl(r.route) + "#restaurant",
    name: `Bombay Babu ${r.name}`,
    url: absoluteUrl(es ? r.esRoute : r.route),
    telephone: r.phone,
    address: postalAddress(r),
    servesCuisine: ["Indian", "Halal", "Vegetarian", "Vegan"],
    acceptsReservations: true,
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Bombay Babu ${r.name} ${r.locality}`)}`,
    brand: { "@id": ORG_ID },
  };
}

/** schema.org graph for a page: organisation + website everywhere, the restaurant on its own page, breadcrumbs. */
export function structuredData(page: PageRecord, description: string, image: string) {
  const es = page.lang.startsWith("es");
  const home = page.alternates[page.lang.slice(0, 2)] ?? "/";
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: SITE_NAME,
      url: SITE_URL + "/",
      logo: absoluteUrl("/sites/bombay-babu/wp-content/uploads/2025/07/logobombay.webp"),
      telephone: MAIN_PHONE,
      foundingDate: "1994",
      sameAs: [
        "https://www.facebook.com/bombaybabutenerife/",
        "https://www.instagram.com/bombaybabutenerife/",
        "https://www.youtube.com/channel/UCZyZOKX7wfdFafZ__e7S_Kw",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL + "/",
      name: SITE_NAME,
      inLanguage: page.lang,
      publisher: { "@id": ORG_ID },
    },
    {
      "@type": "WebPage",
      "@id": absoluteUrl(page.route),
      url: absoluteUrl(page.route),
      name: page.title,
      description,
      inLanguage: page.lang,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      primaryImageOfPage: { "@type": "ImageObject", url: absoluteUrl(image) },
    },
  ];

  const own = RESTAURANTS.find((r) => r.route === page.route || r.esRoute === page.route);
  if (own) graph.push({ ...restaurantNode(own, es), image: absoluteUrl(image) });
  else if (page.route === home || /restaurant(e)?s\/$/.test(page.route)) graph.push(...RESTAURANTS.map((r) => restaurantNode(r, es)));

  if (page.route !== home) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: es ? "Inicio" : "Home", item: absoluteUrl(home) },
        { "@type": "ListItem", position: 2, name: page.title.replace(/\s+[-–|]\s+Bombay Babu.*$/i, ""), item: absoluteUrl(page.route) },
      ],
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}
