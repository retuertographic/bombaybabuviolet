# bombay-babu.com clone

Every public page of https://bombay-babu.com (WordPress + Elementor + WPML) rebuilt as
statically generated Next.js routes under one catch-all route.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run check      # lint + typecheck + production build (83 pages prerendered)
```

## How it is built

| Piece | File |
| --- | --- |
| Catch-all route, static params, metadata (title, description, hreflang) | `src/app/[[...slug]]/page.tsx` |
| Global stylesheet order (theme, Elementor, plugins, self-hosted Google Fonts) | `src/app/layout.tsx`, `src/content/bombay-babu/global-css.json` |
| Page shell: header, content, footer, popups, cookie bar | `src/components/sites/bombay-babu/SitePage.tsx` |
| Elementor tree renderer (sections/columns/widgets) | `ElementorTree.tsx`, `attrs.ts` |
| Main menu + mobile toggle + WPML language switcher (from each page's hreflang) | `NavMenu.tsx` |
| Popups (TheFork reservation widgets, maps, legal) | `Popup.tsx` |
| Real3D flipbook replacement (vegan / gluten-free / kebab menus) | `FlipBook.tsx` |
| Hand-written HTML widgets with their own JS (allergen table, menu explorer, festive menus, promo lightboxes) | `HtmlWidget.tsx` |
| Elementor frontend behaviour: entrance animations, stretched sections, YouTube background video, background slideshows, accordions, image lightbox, popup triggers, form submit, client-side navigation | `ElementorRuntime.tsx` |
| GDPR cookie bar + settings modal | `CookieBanner.tsx` |
| Page content (one JSON tree per page), headers/footers per language, popups | `src/content/bombay-babu/` |
| Images, CSS, fonts, flags | `public/sites/bombay-babu/` |

Page content is data, not hard-coded JSX: each page JSON holds the Elementor element tree
(structural elements with their classes/settings, and widgets with their content). Styling
comes from the site's own Elementor CSS, so responsive breakpoints behave like the source.

### Re-extracting

Scripts in `scripts/bombay-babu/` regenerate everything from freshly downloaded HTML:

```bash
python3 -I scripts/bombay-babu/extract.py <raw_html_dir> <pages.txt>
python3 -I scripts/bombay-babu/css_inventory.py <raw_html_dir>
python3 -I scripts/bombay-babu/download.py
```

`<raw_html_dir>` holds one file per URL named after its path (`/es/menu/` → `es__menu.html`,
home → `home.html`); `pages.txt` lists the URLs. The source's firewall rejects browser user agents
from some networks, so `download.py` uses curl's default agent for the site.

## Scope

All 83 real pages from the site's page sitemap: EN + ES pages, food and drinks menus in
FR / DE / NL / NO / RU / SV, restaurant pages, legal pages, campaign pages.

Left out on purpose (theme demo leftovers, test copies, WooCommerce flows):
`retailhut-*`, `shopx`, `shopxx`, `shop`, `cartx`, `checkoutx`, `cart`, `checkout`,
`my-account`, `about-us`, `evercompare`, `elementor-10810`, `en-copy`,
`reservations-copy`, `festive-home-section-en`, `seccion-festiva-home-es`,
`google-reviews`, `tripadvisor-reviews`, the furniture demo blog posts and the individual
WooCommerce product/voucher pages. Links to those keep pointing at bombay-babu.com
(e.g. footer "My Orders", "Gift Cards", voucher product cards).

## Route map

| Source | Local route | Lang | Title |
| --- | --- | --- | --- |
| `https://bombay-babu.com/` | `/` | en-US | Bombay Babu Restaurants |
| `https://bombay-babu.com/allergens/` | `/allergens/` | en-US | Allergens |
| `https://bombay-babu.com/daily-menu/` | `/daily-menu/` | en-US | Daily Menu |
| `https://bombay-babu.com/de/getraenkekarte/` | `/de/getraenkekarte/` | de-DE | Getränkekarte |
| `https://bombay-babu.com/de/speisekarte/` | `/de/speisekarte/` | de-DE | Speisekarte |
| `https://bombay-babu.com/delivery-pr/` | `/delivery-pr/` | en-US | Delivery PR |
| `https://bombay-babu.com/delivery/` | `/delivery/` | en-US | Delivery |
| `https://bombay-babu.com/drinks-menu/` | `/drinks-menu/` | en-US | Drinks Menu |
| `https://bombay-babu.com/es/` | `/es/` | es-ES | Restaurantes Bombay Babu |
| `https://bombay-babu.com/es/alergenos/` | `/es/alergenos/` | es-ES | Alérgenos |
| `https://bombay-babu.com/es/aviso-legal/` | `/es/aviso-legal/` | es-ES | Aviso Legal |
| `https://bombay-babu.com/es/comerciales/` | `/es/comerciales/` | es-ES | Comerciales |
| `https://bombay-babu.com/es/cupones/` | `/es/cupones/` | es-ES | Cupones |
| `https://bombay-babu.com/es/delivery-pr/` | `/es/delivery-pr/` | es-ES | Pedido Online |
| `https://bombay-babu.com/es/halal/` | `/es/halal/` | es-ES | Halal |
| `https://bombay-babu.com/es/la-tejita-promos/` | `/es/la-tejita-promos/` | es-ES | La Tejita promos |
| `https://bombay-babu.com/es/live-music/` | `/es/live-music/` | es-ES | Live Music |
| `https://bombay-babu.com/es/mapa-de-web/` | `/es/mapa-de-web/` | es-ES | Mapa de web |
| `https://bombay-babu.com/es/menu-de-bebidas/` | `/es/menu-de-bebidas/` | es-ES | Menú de bebidas |
| `https://bombay-babu.com/es/menu-kebabs/` | `/es/menu-kebabs/` | es-ES | Menú Kebabs |
| `https://bombay-babu.com/es/menu-sin-gluten/` | `/es/menu-sin-gluten/` | es-ES | Menú sin gluten |
| `https://bombay-babu.com/es/menu-vegano/` | `/es/menu-vegano/` | es-ES | Menú vegano |
| `https://bombay-babu.com/es/menu/` | `/es/menu/` | es-ES | Menú |
| `https://bombay-babu.com/es/pedidos/` | `/es/pedidos/` | es-ES | Pedidos |
| `https://bombay-babu.com/es/politica-de-cookies/` | `/es/politica-de-cookies/` | es-ES | Política de Cookies |
| `https://bombay-babu.com/es/politica-de-privacidad/` | `/es/politica-de-privacidad/` | es-ES | Política de Privacidad |
| `https://bombay-babu.com/es/portal-de-transparencia/` | `/es/portal-de-transparencia/` | es-ES | Portal de Transparencia |
| `https://bombay-babu.com/es/reservas-bonos-vip/` | `/es/reservas-bonos-vip/` | es-ES | Reservas Bonos Vip |
| `https://bombay-babu.com/es/reservas/` | `/es/reservas/` | es-ES | Reservas |
| `https://bombay-babu.com/es/restaurante-callao-salvaje/` | `/es/restaurante-callao-salvaje/` | es-ES | Restaurante Callao Salvaje |
| `https://bombay-babu.com/es/restaurante-duke-shops/` | `/es/restaurante-duke-shops/` | es-ES | Restaurante Duke Shops |
| `https://bombay-babu.com/es/restaurante-la-gran-manzana/` | `/es/restaurante-la-gran-manzana/` | es-ES | Restaurante La Gran Manzana |
| `https://bombay-babu.com/es/restaurante-la-tejita-street-market/` | `/es/restaurante-la-tejita-street-market/` | es-ES | Restaurante La Tejita Street Market |
| `https://bombay-babu.com/es/restaurante-playa-la-arena/` | `/es/restaurante-playa-la-arena/` | es-ES | Restaurante Playa la Arena |
| `https://bombay-babu.com/es/restaurante-playa-paraiso/` | `/es/restaurante-playa-paraiso/` | es-ES | Restaurante Playa Paraíso |
| `https://bombay-babu.com/es/restaurante-santa-cruz/` | `/es/restaurante-santa-cruz/` | es-ES | Restaurante Santa Cruz |
| `https://bombay-babu.com/es/restaurante-torviscas-playa/` | `/es/restaurante-torviscas-playa/` | es-ES | Restaurante Torviscas Playa |
| `https://bombay-babu.com/es/restaurantes/` | `/es/restaurantes/` | es-ES | Restaurantes |
| `https://bombay-babu.com/es/stop-sms/` | `/es/stop-sms/` | es-ES | STOP SMS |
| `https://bombay-babu.com/es/terminos-y-condiciones/` | `/es/terminos-y-condiciones/` | es-ES | Términos y Condiciones |
| `https://bombay-babu.com/es/vales-regalo/` | `/es/vales-regalo/` | es-ES | Vales Regalo |
| `https://bombay-babu.com/event-countdown-pro/` | `/event-countdown-pro/` | en-US | event-countdown-pro |
| `https://bombay-babu.com/festive-menus/` | `/festive-menus/` | en-US | Festive Menus |
| `https://bombay-babu.com/fr/carte-des-boissons/` | `/fr/carte-des-boissons/` | fr-FR | Carte des boissons |
| `https://bombay-babu.com/fr/le-menu/` | `/fr/le-menu/` | fr-FR | Le Menu |
| `https://bombay-babu.com/gift-vouchers/` | `/gift-vouchers/` | en-US | Gift Vouchers |
| `https://bombay-babu.com/gluten-free-menu/` | `/gluten-free-menu/` | en-US | Gluten Free Menu |
| `https://bombay-babu.com/halal/` | `/halal/` | en-US | Halal |
| `https://bombay-babu.com/holi-costa-adeje-june-8th-2025/` | `/holi-costa-adeje-june-8th-2025/` | en-US | Holi Costa Adeje June 8th 2025 |
| `https://bombay-babu.com/influencers/` | `/influencers/` | en-US | Bombay Babu Restaurants |
| `https://bombay-babu.com/kebabs-menu/` | `/kebabs-menu/` | en-US | Kebabs Menu |
| `https://bombay-babu.com/la-tejita-promos/` | `/la-tejita-promos/` | en-US | La Tejita promos |
| `https://bombay-babu.com/live-music/` | `/live-music/` | en-US | Live Music |
| `https://bombay-babu.com/menu/` | `/menu/` | en-US | Menu |
| `https://bombay-babu.com/menus-festivos/` | `/menus-festivos/` | en-US | Menús Festivos |
| `https://bombay-babu.com/nl/drankenmenu/` | `/nl/drankenmenu/` | nl-NL | Drankenmenu |
| `https://bombay-babu.com/nl/menu/` | `/nl/menu/` | nl-NL | Menu |
| `https://bombay-babu.com/no/drikkemeny/` | `/no/drikkemeny/` | nb-NO | Drikkemeny |
| `https://bombay-babu.com/no/matmeny/` | `/no/matmeny/` | nb-NO | Matmeny |
| `https://bombay-babu.com/reservations-world-cup/` | `/reservations-world-cup/` | en-US | Reservations - world cup |
| `https://bombay-babu.com/reservations/` | `/reservations/` | en-US | Reservations |
| `https://bombay-babu.com/restaurant-callao-salvaje/` | `/restaurant-callao-salvaje/` | en-US | Restaurant Callao Salvaje |
| `https://bombay-babu.com/restaurant-duke-shops/` | `/restaurant-duke-shops/` | en-US | Restaurant Duke Shops |
| `https://bombay-babu.com/restaurant-la-gran-manzana/` | `/restaurant-la-gran-manzana/` | en-US | Restaurant La Gran Manzana |
| `https://bombay-babu.com/restaurant-la-tejita-street-market/` | `/restaurant-la-tejita-street-market/` | en-US | Restaurant La Tejita Street Market |
| `https://bombay-babu.com/restaurant-playa-la-arena/` | `/restaurant-playa-la-arena/` | en-US | Restaurant Playa la Arena |
| `https://bombay-babu.com/restaurant-playa-paraiso/` | `/restaurant-playa-paraiso/` | en-US | Restaurant Playa Paraíso |
| `https://bombay-babu.com/restaurant-santa-cruz/` | `/restaurant-santa-cruz/` | en-US | Restaurant Santa Cruz |
| `https://bombay-babu.com/restaurant-torviscas-playa/` | `/restaurant-torviscas-playa/` | en-US | Restaurant Torviscas Playa |
| `https://bombay-babu.com/restaurants/` | `/restaurants/` | en-US | Restaurants |
| `https://bombay-babu.com/ru/menu-ru/` | `/ru/menu-ru/` | ru-RU | Меню еды |
| `https://bombay-babu.com/ru/меню-напитков/` | `/ru/меню-напитков/` | ru-RU | МЕНЮ НАПИТКОВ |
| `https://bombay-babu.com/sitemap/` | `/sitemap/` | en-US | Sitemap |
| `https://bombay-babu.com/special-menu-explorer/` | `/special-menu-explorer/` | en-US | Special Menu Explorer |
| `https://bombay-babu.com/stop-sms/` | `/stop-sms/` | en-US | STOP SMS |
| `https://bombay-babu.com/sv/dryckmeny/` | `/sv/dryckmeny/` | sv-SE | DRYCKMENY |
| `https://bombay-babu.com/sv/mat-meny/` | `/sv/mat-meny/` | sv-SE | MAT MENY |
| `https://bombay-babu.com/terms-and-conditions/` | `/terms-and-conditions/` | en-US | Terms and Conditions |
| `https://bombay-babu.com/thank-you-for-your-booking-2/` | `/thank-you-for-your-booking-2/` | en-US | Thank you for your booking |
| `https://bombay-babu.com/thank-you-for-your-booking/` | `/thank-you-for-your-booking/` | en-US | Thank you for your booking |
| `https://bombay-babu.com/tour/` | `/tour/` | en-US | Tour |
| `https://bombay-babu.com/vegan-menu/` | `/vegan-menu/` | en-US | Vegan Menu |
| `https://bombay-babu.com/vouchers/` | `/vouchers/` | en-US | Vouchers |

## Known differences

- **Forms** (Elementor forms: quick-booking popups, influencers, stop SMS) are sent to
  WhatsApp instead of WordPress (`whatsapp-form.ts`): after validation the visitor's
  WhatsApp opens with the filled-in fields. Bookings go to the chosen restaurant's number;
  other forms go to 660 292 929 (`DEFAULT_WHATSAPP`).
- **Shopping cart / Order button / voucher purchase** link to the live WooCommerce shop.
- **"Bombay Babu AI chat"** bubble (third-party script) is not included.
- **Real3D flipbook**: replaced with a simpler page viewer (spreads, arrows, swipe,
  fullscreen) without the 3D page-turn animation; the book renders a little smaller.
- **TheFork / Google Maps / YouTube** embeds are the live third-party widgets, as on the source.
- Popup contents that showed raw `[contact-form-7 ...]` shortcodes on the source show them here too.

Comparison screenshots: `docs/design-references/bombay-babu/` (source left, clone right in each pair).

## Optimization and report (December 2026)

| Step | Command / file |
| --- | --- |
| WebP images + `image-sizes.json` (width/height, lazy loading) | `node scripts/bombay-babu/optimize-images.mjs` |
| Merged + purged global CSS (`site.css`) and one CSS file per page (`page-css/`) | `node scripts/bombay-babu/build-css.mjs` |
| SEO: canonical, Open Graph, schema.org, robots, sitemap, llms.txt | `src/lib/bombay-babu/{site,seo}.ts`, `src/app/{robots,sitemap}.ts`, `src/app/llms.txt/route.ts` |
| WhatsApp button + mobile bar | `src/components/sites/bombay-babu/FloatingActions.tsx` |
| GDPR consent (scripts only after opt-in) | `CookieBanner.tsx`, `consent.ts` |
| 404 page | `src/app/global-not-found.tsx` |

Measurements (`metricas/`) use the `web-relanzamiento-rgd` skill scripts, same day, 3 passes:

```bash
PAGES="/,/daily-menu/,/reservations/,/restaurant-playa-paraiso/" node <skill>/scripts/measure.cjs https://bombayviolet.retuertographicdesign.com metricas/optimizada 3
PAGES="..." node <skill>/scripts/axe-audit.cjs https://bombayviolet.retuertographicdesign.com metricas/axe-optimizada.json
PAGES="..." node <skill>/scripts/mobile-check.cjs https://bombayviolet.retuertographicdesign.com metricas/movil-optimizada.json
```

Regenerate the report (PDF + PPTX for Google Slides) from `informe/informe.json`:

```bash
cd docs/research/bombay-babu/informe
python3 <skill>/scripts/build_report.py informe.json
node <skill>/scripts/export_report.cjs informe.html Informe-web-Bombay-Babu.pdf png
python3 <skill>/scripts/build_slides.py informe.json
```
