import { loadChrome, loadPopup } from "@/lib/bombay-babu/content";
import type { PageRecord } from "@/lib/bombay-babu/types";
import { CookieBanner } from "./CookieBanner";
import { ElementorRuntime } from "./ElementorRuntime";
import { ElementorTree, type TreeContext } from "./ElementorTree";
import { Popup } from "./Popup";

/** One bombay-babu.com page: header, Elementor page content, footer and popups. */
export async function SitePage({ page }: { page: PageRecord }) {
  const ctx: TreeContext = { route: page.route, lang: page.lang, alternates: page.alternates };
  const [header, footer, popups] = await Promise.all([
    page.header ? loadChrome(page.header) : null,
    page.footer ? loadChrome(page.footer) : null,
    Promise.all(page.popups.map(async (id) => ({ id, doc: await loadPopup(id) }))),
  ]);
  const seen = new Set<string>();
  const uniquePopups = popups.filter(({ doc }) => {
    const pid = doc.a["data-elementor-id"];
    if (seen.has(pid)) return false;
    seen.add(pid);
    return true;
  });

  return (
    <div className="bb-site">
      {page.css.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="bb-page" />
      ))}
      {page.inlineCss.map((css, i) => (
        <style key={i} href={`bb-inline-${page.route}-${i}`} precedence="bb-page">
          {css}
        </style>
      ))}
      {header && <ElementorTree node={header} ctx={ctx} />}
      <main id="content" className={page.mainClass || "site-main"}>
        <div className="page-content">{page.main && <ElementorTree node={page.main} ctx={ctx} />}</div>
      </main>
      {footer && <ElementorTree node={footer} ctx={ctx} />}
      <div className="bb-popups">
        {uniquePopups.map(({ id, doc }) => (
          <Popup key={id} id={id} doc={doc} ctx={ctx} />
        ))}
      </div>
      <CookieBanner />
      <ElementorRuntime route={page.route} lang={page.lang} bodyClass={page.bodyClass} />
    </div>
  );
}
