import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import indexJson from "@/content/bombay-babu/index.json";
import globalCss from "@/content/bombay-babu/global-css.json";
import imageSizes from "@/content/bombay-babu/image-sizes.json";
import pageCss from "@/content/bombay-babu/page-css.json";
import { prefixContent, stripBase, withBase } from "./base-path";
import { isWidget, type ElementNode, type PageIndexEntry, type PageRecord, type TreeNode } from "./types";

const ROOT = path.join(process.cwd(), "src", "content", "bombay-babu");

export const pageIndex = indexJson as PageIndexEntry[];
export const globalStylesheets = (globalCss as string[]).map(withBase);

/** The page's stylesheets, merged into one file by scripts/bombay-babu/build-css.mjs when available. */
export function pageStylesheets(slug: string, fallback: string[]): string[] {
  const merged = (pageCss as Record<string, string>)[slug];
  return merged ? [withBase(merged)] : fallback;
}

async function readJson<T>(...parts: string[]): Promise<T> {
  return JSON.parse(prefixContent(await readFile(path.join(ROOT, ...parts), "utf8"))) as T;
}

/** Route ("/es/menu/") for a catch-all slug array. */
export function routeFromSlug(slug: string[] | undefined): string {
  if (!slug || slug.length === 0) return "/";
  return `/${slug.map((s) => decodeURIComponent(s)).join("/")}/`;
}

export function findPage(route: string): PageIndexEntry | undefined {
  return pageIndex.find((p) => p.route === route);
}

const SIZES = imageSizes as unknown as Record<string, [number, number]>;

/** Adds width/height (no layout shift) and, below the fold, lazy loading to <img> tags. */
function tuneImgTag(tag: string, lazy: boolean): string {
  let out = tag;
  const src = tag.match(/\ssrc="([^"]+)"/)?.[1];
  const size = src ? SIZES[stripBase(src)] : undefined;
  if (size && !/\swidth=/.test(out)) out = out.replace(/^<img\b/, `<img width="${size[0]}" height="${size[1]}"`);
  if (lazy && !/\sloading=/.test(out)) out = out.replace(/^<img\b/, '<img loading="lazy"');
  return out;
}

/** Spanish numbers written without prefix (922…, 0034922…) dial wrongly from foreign phones. */
const fixTel = (href: string) => href.replace(/^tel:(?:00\s*34|\+34)?\s*([6-9]\d{2})\s*(\d{3})\s*(\d{3})$/, "tel:+34$1$2$3");

/** Accessibility fixes for markup copied from the source (no visual change). */
function fixHtml(html: string): string {
  return (
    html
      // links whose only content is an image without alt (logo): name them after the image's target
      .replace(/(<a\b[^>]*href="([^"]*)"[^>]*>\s*<img\b[^>]*?)\salt=""([^>]*>\s*<\/a>)/g, (m, pre: string, href: string, post: string) => {
        const home = /^(\/[a-z]{2})?\/?$/.test(stripBase(href));
        return `${pre} alt="${home ? "Bombay Babu Restaurants" : "Bombay Babu"}"${post}`;
      })
      // icon-only "back to top" links
      .replace(/<a\b(?![^>]*aria-label)([^>]*href="#top"[^>]*)>/g, '<a aria-label="Back to top"$1>')
      .replace(/href="(tel:[^"]+)"/g, (_, h: string) => `href="${fixTel(h)}"`)
  );
}

function tuneTree(node: TreeNode, lazy: boolean): void {
  if (typeof node === "string") return;
  if (isWidget(node)) {
    if (node.html?.includes("<img")) node.html = node.html.replace(/<img\b[^>]*>/g, (t) => tuneImgTag(t, lazy));
    if (node.html) node.html = fixHtml(node.html);
    return;
  }
  if (node.t === "a" && node.a.href?.startsWith("tel:")) node.a.href = fixTel(node.a.href);
  if (node.t === "img") {
    const size = SIZES[stripBase(node.a.src ?? "")];
    if (size && !node.a.width) Object.assign(node.a, { width: String(size[0]), height: String(size[1]) });
    if (lazy && !node.a.loading) node.a.loading = "lazy";
  }
  node.c.forEach((c) => tuneTree(c, lazy));
}

/**
 * Headings that skip a level (h1 → h3) get the level they stand for via ARIA, so screen readers
 * get a coherent outline while the source styles (bound to the tag) stay untouched.
 */
function fixHeadingOrder(root: TreeNode | null): void {
  let prev = 0;
  const visit = (n: TreeNode) => {
    if (typeof n === "string") return;
    if (isWidget(n)) {
      if (!n.html) return;
      n.html = n.html.replace(/<h([1-6])\b([^>]*)>/g, (m, lv: string, rest: string) => {
        let level = Number(lv);
        if (prev && level > prev + 1 && !/aria-level/.test(rest)) {
          level = prev + 1;
          m = `<h${lv} role="heading" aria-level="${level}"${rest}>`;
        }
        prev = level;
        return m;
      });
      return;
    }
    n.c.forEach(visit);
  };
  visit(root ?? "");
}

/** Wraps the header / footer template in its landmark; nested <header>/<footer> tags become plain blocks. */
function landmark(doc: ElementNode, tag: "header" | "footer"): void {
  doc.t = tag;
  const flatten = (n: TreeNode) => {
    if (typeof n === "string") return;
    if (isWidget(n)) {
      if (n.html) n.html = n.html.replace(/<(\/?)(header|footer)\b/g, "<$1div");
      return;
    }
    if (n.t === "header" || n.t === "footer") n.t = "div";
    n.c.forEach(flatten);
  };
  doc.c.forEach(flatten);
}

export const loadPage = cache(async (slug: string) => {
  const page = await readJson<PageRecord>("pages", `${slug}.json`);
  fixHeadingOrder(page.main);
  // the first section is on screen at load; everything after it can wait
  let seenFirst = false;
  page.main?.c.forEach((c) => {
    const isSection = typeof c !== "string" && !isWidget(c);
    tuneTree(c, seenFirst);
    if (isSection) seenFirst = true;
  });
  return page;
});
export const loadChrome = cache(async (id: string) => {
  const doc = await readJson<ElementNode>("chrome", `${id}.json`);
  tuneTree(doc, id.startsWith("footer"));
  landmark(doc, id.startsWith("footer") ? "footer" : "header");
  return doc;
});
export const loadPopup = cache(async (id: string) => {
  const doc = await readJson<ElementNode>("popups", `${id}.json`);
  tuneTree(doc, true);
  return doc;
});

/** First background-slideshow image in the page's first section: usually the largest thing on screen. */
export function heroSlide(main: ElementNode | null): string | null {
  const first = main?.c.find((c): c is ElementNode => typeof c !== "string" && !isWidget(c));
  const walk = (n: TreeNode, depth: number): string | null => {
    if (typeof n === "string" || isWidget(n) || depth > 4) return null;
    const m = n.a["data-settings"]?.match(/"background_slideshow_gallery":\s*\[\{[^}]*?"url":\s*"([^"]+)"/);
    if (m) return m[1].replace(/\\\//g, "/");
    for (const c of n.c) {
      const hit = walk(c, depth + 1);
      if (hit) return hit;
    }
    return null;
  };
  return first ? walk(first, 0) : null;
}

