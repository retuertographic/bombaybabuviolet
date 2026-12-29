/**
 * Site-wide facts used by SEO metadata, structured data, sitemap, llms.txt and the contact buttons.
 * Addresses, phones and WhatsApp numbers are the ones published on each restaurant page of
 * bombay-babu.com (phones normalised to +34).
 */

/** Public URL of this site (canonical, Open Graph, sitemap). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://bombayviolet.retuertographicdesign.com").replace(/\/$/, "");

export const SITE_NAME = "Bombay Babu Restaurants";

export const SITE_DESCRIPTION =
  "Bombay Babu: authentic Indian cuisine in Tenerife since 1994. Eight restaurants in Costa Adeje, Playa Paraíso, Callao Salvaje, Playa La Arena, Las Chafiras, La Tejita and Santa Cruz.";

/** Main booking line, shown in the mobile action bar. */
export const MAIN_PHONE = "+34922719463";

export interface Restaurant {
  name: string;
  /** English route; the Spanish one is `esRoute`. */
  route: string;
  esRoute: string;
  street: string;
  postalCode: string;
  locality: string;
  phone: string;
  whatsapp?: string;
}

export const RESTAURANTS: Restaurant[] = [
  { name: "Torviscas Playa", route: "/restaurant-torviscas-playa/", esRoute: "/es/restaurante-torviscas-playa/", street: "C. Valencia, 4", postalCode: "38660", locality: "Costa Adeje", phone: "+34922719463", whatsapp: "34660292929" },
  { name: "La Gran Manzana", route: "/restaurant-la-gran-manzana/", esRoute: "/es/restaurante-la-gran-manzana/", street: "C. la Folia, 16", postalCode: "38639", locality: "Las Chafiras", phone: "+34922719463", whatsapp: "34660292929" },
  { name: "The Duke Shops", route: "/restaurant-duke-shops/", esRoute: "/es/restaurante-duke-shops/", street: "Avenida Bruselas 14, CC The Duke, local 6, planta alta", postalCode: "38660", locality: "Adeje", phone: "+34922776290", whatsapp: "34676506692" },
  { name: "Playa Paraíso", route: "/restaurant-playa-paraiso/", esRoute: "/es/restaurante-playa-paraiso/", street: "Av. Adeje 300", postalCode: "38678", locality: "Adeje", phone: "+34922776290" },
  { name: "Callao Salvaje", route: "/restaurant-callao-salvaje/", esRoute: "/es/restaurante-callao-salvaje/", street: "C. el Jable, 45", postalCode: "38678", locality: "Callao Salvaje", phone: "+34922723514", whatsapp: "34609790051" },
  { name: "Playa La Arena", route: "/restaurant-playa-la-arena/", esRoute: "/es/restaurante-playa-la-arena/", street: "Av. Marítima Puerto de Santiago, 39", postalCode: "38683", locality: "Santiago del Teide", phone: "+34922862325", whatsapp: "34650423761" },
  { name: "La Tejita Street Market", route: "/restaurant-la-tejita-street-market/", esRoute: "/es/restaurante-la-tejita-street-market/", street: "C. El Cano, 10", postalCode: "38618", locality: "Granadilla", phone: "+34922705092", whatsapp: "34690069768" },
  { name: "Santa Cruz (Mencey)", route: "/restaurant-santa-cruz/", esRoute: "/es/restaurante-santa-cruz/", street: "Rbla. de Sta. Cruz 114", postalCode: "38001", locality: "Santa Cruz de Tenerife", phone: "+34922275671", whatsapp: "34660292929" },
];

export const absoluteUrl = (path: string) => SITE_URL + (path.startsWith("/") ? path : `/${path}`);
