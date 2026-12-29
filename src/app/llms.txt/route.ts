import { pageIndex } from "@/lib/bombay-babu/content";
import { isNoIndex } from "@/lib/bombay-babu/seo";
import { absoluteUrl, MAIN_PHONE, RESTAURANTS, SITE_DESCRIPTION, SITE_NAME } from "@/lib/bombay-babu/site";

export const dynamic = "force-static";

/** llms.txt (https://llmstxt.org): a plain summary of the site for AI assistants and answer engines. */
export function GET() {
  const pages = pageIndex.filter((p) => !isNoIndex(p.route));
  const section = (title: string, list: typeof pages) =>
    [`## ${title}`, "", ...list.map((p) => `- [${p.title.replace(/\s+[-–|]\s+Bombay Babu.*$/i, "")}](${absoluteUrl(p.route)})`), ""].join("\n");
  const body = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `Bookings: ${MAIN_PHONE} or ${absoluteUrl("/reservations/")}. Menus in English, Spanish, German, French, Dutch, Swedish, Norwegian and Russian.`,
    "",
    "## Restaurants",
    "",
    ...RESTAURANTS.map(
      (r) =>
        `- [Bombay Babu ${r.name}](${absoluteUrl(r.route)}): ${r.street}, ${r.postalCode} ${r.locality}, Tenerife. Phone ${r.phone}` +
        (r.whatsapp ? `, WhatsApp +${r.whatsapp}.` : "."),
    ),
    "",
    section("English pages", pages.filter((p) => p.lang === "en-US")),
    section("Páginas en español", pages.filter((p) => p.lang === "es-ES")),
    section("Other languages", pages.filter((p) => !["en-US", "es-ES"].includes(p.lang))),
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
