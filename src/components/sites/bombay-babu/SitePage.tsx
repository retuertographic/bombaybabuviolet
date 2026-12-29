import { preload } from "react-dom";
import { heroSlide, loadChrome, loadPopup, pageStylesheets } from "@/lib/bombay-babu/content";
import { pageDescription, pageImage, structuredData } from "@/lib/bombay-babu/seo";
import type { PageRecord } from "@/lib/bombay-babu/types";
import { CookieBanner } from "./CookieBanner";
import { ElementorRuntime } from "./ElementorRuntime";
import { ElementorTree, type TreeContext } from "./ElementorTree";
import { FloatingActions } from "./FloatingActions";
import { Popup } from "./Popup";

/** One bombay-babu.com page: header, Elementor page content, footer and popups. */
type Props = {
  page: PageRecord;
  slug: string;
  /** Replaces the page content (404 page). */
  children?: React.ReactNode;
  noPopups?: boolean;
};

export async function SitePage({ page, slug, children, noPopups }: Props) {
  const ctx: TreeContext = { route: page.route, lang: page.lang, alternates: page.alternates };
  const [header, footer, popups] = await Promise.all([
    page.header ? loadChrome(page.header) : null,
    page.footer ? loadChrome(page.footer) : null,
    Promise.all((noPopups ? [] : page.popups).map(async (id) => ({ id, doc: await loadPopup(id) }))),
  ]);
  const hero = heroSlide(page.main);
  if (hero) preload(hero, { as: "image", fetchPriority: "high" });
  const jsonLd = children ? null : structuredData(page, pageDescription(page), pageImage(page, hero));
  const seen = new Set<string>();
  const uniquePopups = popups.filter(({ doc }) => {
    const pid = doc.a["data-elementor-id"];
    if (seen.has(pid)) return false;
    seen.add(pid);
    return true;
  });

  return (
    <div className="bb-site">
      {pageStylesheets(slug, page.css).map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="bb-page" />
      ))}
      {page.inlineCss.map((css, i) => (
        <style key={i} href={`bb-inline-${page.route}-${i}`} precedence="bb-page">
          {css}
        </style>
      ))}
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      )}
      <a className="bb-skip-link" href="#content">
        {page.lang.startsWith("es") ? "Saltar al contenido" : "Skip to content"}
      </a>
      {header && <ElementorTree node={header} ctx={ctx} />}
      <main id="content" tabIndex={-1} className={page.mainClass || "site-main"}>
        <div className="page-content">{children ?? (page.main && <ElementorTree node={page.main} ctx={ctx} />)}</div>
      </main>
      {footer && <ElementorTree node={footer} ctx={ctx} />}
      <div className="bb-popups">
        {uniquePopups.map(({ id, doc }) => (
          <Popup key={id} id={id} doc={doc} ctx={ctx} />
        ))}
      </div>
      <FloatingActions lang={page.lang} />
      <CookieBanner lang={page.lang} />
      <ElementorRuntime route={page.route} lang={page.lang} bodyClass={page.bodyClass} />
    </div>
  );
}
