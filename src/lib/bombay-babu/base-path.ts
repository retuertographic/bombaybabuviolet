/**
 * Path prefix when the site is served from a sub-path (GitHub Pages project
 * site: /bombaybabuviolet). Empty for a root deployment.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefix a root-relative URL ("/sites/…", "/menu/") with the base path. */
export function withBase(url: string): string {
  if (!BASE_PATH || !url.startsWith("/") || url.startsWith("//") || url.startsWith(`${BASE_PATH}/`)) return url;
  return BASE_PATH + url;
}

/** Remove the base path from a URL taken from the DOM (for router.push). */
export function stripBase(url: string): string {
  if (BASE_PATH && url.startsWith(`${BASE_PATH}/`)) return url.slice(BASE_PATH.length);
  return url;
}

/**
 * Rewrite root-relative asset URLs and internal links inside raw JSON content
 * (HTML strings, inline styles, widget settings) for a sub-path deployment.
 * Structured menu hrefs ("href": "/…") are left alone: next/link adds the base.
 */
export function prefixContent(json: string): string {
  if (!BASE_PATH) return json;
  return json
    .replaceAll("/sites/bombay-babu/", `${BASE_PATH}/sites/bombay-babu/`)
    .replace(new RegExp(String.raw`href=\\"/(?!/|${BASE_PATH.slice(1)}/)`, "g"), `href=\\"${BASE_PATH}/`);
}
