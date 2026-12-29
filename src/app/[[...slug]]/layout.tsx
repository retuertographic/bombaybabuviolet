import type { Metadata } from "next";
import { withBase } from "@/lib/bombay-babu/base-path";
import { findPage, globalStylesheets, loadPage, routeFromSlug } from "@/lib/bombay-babu/content";
import "../globals.css";

export const metadata: Metadata = {
  title: "Bombay Babu Restaurants",
  icons: { icon: withBase("/sites/bombay-babu/favicon.png") },
};

// Body classes shared by every source page (theme, kit and plugin hooks the stylesheets target),
// used when a page record has none.
const BODY_CLASS =
  "wp-singular page-template-default page wp-custom-logo wp-embed-responsive wp-theme-hello-elementor theme-hello-elementor woocommerce-no-js hello-elementor-default elementor-default elementor-kit-8265 elementor-page";

type Props = Readonly<{ children: React.ReactNode; params: Promise<{ slug?: string[] }> }>;

/**
 * Root layout, inside the catch-all segment so every page is served with its own language and the
 * body classes the source stylesheets expect (e.g. elementor-page-<id>) from the first paint.
 */
export default async function RootLayout({ children, params }: Props) {
  const entry = findPage(routeFromSlug((await params).slug));
  const page = entry ? await loadPage(entry.slug) : null;
  return (
    <html lang={page?.lang ?? "en"}>
      <body className={page?.bodyClass || BODY_CLASS}>
        {globalStylesheets.map((href) => (
          <link key={href} rel="stylesheet" href={href} precedence="bb-global" />
        ))}
        {children}
      </body>
    </html>
  );
}
