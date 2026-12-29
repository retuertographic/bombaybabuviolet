import type { Metadata } from "next";
import { SitePage } from "@/components/sites/bombay-babu/SitePage";
import { withBase } from "@/lib/bombay-babu/base-path";
import { globalStylesheets, loadPage } from "@/lib/bombay-babu/content";
import { RESTAURANTS } from "@/lib/bombay-babu/site";
import "./globals.css";

export const metadata: Metadata = {
  title: "Page not found · Página no encontrada - Bombay Babu Restaurants",
  robots: { index: false, follow: true },
  icons: { icon: withBase("/sites/bombay-babu/favicon.png") },
};

/** 404 for any unknown URL: the site's own header and footer, a bilingual message and useful links. */
export default async function GlobalNotFound() {
  const home = await loadPage("home");
  const links = [
    { href: "/", label: "Home · Inicio" },
    { href: "/menu/", label: "Menu · Carta" },
    { href: "/reservations/", label: "Book a table · Reservar" },
    { href: "/restaurants/", label: "Our restaurants · Restaurantes" },
  ];
  return (
    <html lang="en">
      <body className={home.bodyClass}>
        {globalStylesheets.map((href) => (
          <link key={href} rel="stylesheet" href={href} precedence="bb-global" />
        ))}
        <SitePage page={home} slug="home" noPopups>
          <section className="bb-404" aria-labelledby="bb-404-title">
            <p className="bb-404__code" aria-hidden="true">
              404
            </p>
            <h1 id="bb-404-title" className="bb-404__title">
              Page not found
            </h1>
            <p className="bb-404__text">
              The page you are looking for has moved or no longer exists.
              <br />
              <span lang="es">La página que buscas ha cambiado de dirección o ya no existe.</span>
            </p>
            <nav className="bb-404__links" aria-label="Useful links">
              {links.map((l) => (
                <a key={l.href} href={withBase(l.href)}>
                  {l.label}
                </a>
              ))}
            </nav>
            <ul className="bb-404__places">
              {RESTAURANTS.map((r) => (
                <li key={r.route}>
                  <a href={withBase(r.route)}>{r.name}</a> · <a href={`tel:${r.phone}`}>{r.phone.replace(/^\+34/, "+34 ")}</a>
                </li>
              ))}
            </ul>
          </section>
        </SitePage>
      </body>
    </html>
  );
}
