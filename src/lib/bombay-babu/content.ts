import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import indexJson from "@/content/bombay-babu/index.json";
import globalCss from "@/content/bombay-babu/global-css.json";
import { prefixContent, withBase } from "./base-path";
import type { ElementNode, PageIndexEntry, PageRecord } from "./types";

const ROOT = path.join(process.cwd(), "src", "content", "bombay-babu");

export const pageIndex = indexJson as PageIndexEntry[];
export const globalStylesheets = (globalCss as string[]).map(withBase);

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

export const loadPage = cache((slug: string) => readJson<PageRecord>("pages", `${slug}.json`));
export const loadChrome = cache((id: string) => readJson<ElementNode>("chrome", `${id}.json`));
export const loadPopup = cache((id: string) => readJson<ElementNode>("popups", `${id}.json`));
