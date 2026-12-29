// Merge the site-wide WordPress/Elementor stylesheets into one file with only the rules the site uses.
//
// Usage: node scripts/bombay-babu/build-css.mjs
// Input : docs/research/bombay-babu/global-css.json (every stylesheet the source loads, in order)
// Output: public/sites/bombay-babu/site.css and src/content/bombay-babu/global-css.json
//
// The source loads ~80 stylesheets (WooCommerce, WooLentor, WPML, block library…) on every page,
// ~1.3 MB. PurgeCSS keeps a rule when its classes/ids/tags appear in the extracted content
// (src/content/bombay-babu) or in the components (classes the runtime adds: animations, menus,
// popups, cookie bar…). url() references are made absolute so the merged file can live anywhere.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { PurgeCSS } from "purgecss";

const ROOT = process.cwd();
const PUB = path.join(ROOT, "public");
const LIST = path.join(ROOT, "docs", "research", "bombay-babu", "global-css.json");
const OUT_CSS = "/sites/bombay-babu/site.css";

// The full ordered list of source stylesheets, mapped to their mirrored local URLs.
const source = JSON.parse(await readFile(LIST, "utf8"));
const local = ["/sites/bombay-babu/fonts/fonts.css"];
for (const u of source) {
  if (u.includes("fonts.googleapis.com")) continue;
  local.push("/sites/bombay-babu" + decodeURIComponent(new URL(u).pathname));
}

function absolutize(css, fileUrl) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, ref) => {
    if (/^(data:|https?:|\/|#)/.test(ref)) return m;
    const abs = new URL(ref, "https://x" + fileUrl).pathname;
    return `url("${abs}")`;
  });
}

/** Close any blocks a malformed file leaves open, as the browser does at the end of each stylesheet. */
function closeBlocks(css) {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");
  const open = (stripped.match(/\{/g) ?? []).length - (stripped.match(/\}/g) ?? []).length;
  return open > 0 ? css + "}".repeat(open) : css;
}

const parts = [];
let before = 0;
for (const url of local) {
  let css;
  try {
    css = await readFile(path.join(PUB, url), "utf8");
  } catch {
    continue; // not mirrored (e.g. 404 on the source)
  }
  before += css.length;
  css = css.replace(/@charset[^;]+;/gi, "");
  parts.push(`/* ${url.replace("/sites/bombay-babu/", "")} */\n${absolutize(css, url)}`);
}

// Purged file by file: some source stylesheets are malformed (e.g. an unclosed block), which a
// browser confines to that file but which would swallow the following files if merged first.
const results = await new PurgeCSS().purge({
  content: ["src/content/bombay-babu/**/*.json", "src/components/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}"],
  css: parts.map((raw) => ({ raw: closeBlocks(raw) })),
  // keep @font-face and @keyframes (animation names come from data-settings at runtime)
  fontFace: false,
  keyframes: false,
  variables: false,
  safelist: {
    standard: [/^elementor-(active|invisible|sticky|motion)/, /^e--ua-/, /^animated$/, /^dialog-/, /^swiper-/, /^cli-/, /^bb-/, /^wpml-ls/, /^highlighted$/, /^has-submenu$/, /^sub-arrow$/, /^menu-item/, /^current-menu/],
    greedy: [/elementor-nav-menu--dropdown/, /elementor-menu-toggle/, /elementor-message/, /elementor-popup/, /elementor-lightbox/],
  },
});

const css = results.map((r) => r.css).join("\n").replace(/\n{3,}/g, "\n\n");
await writeFile(path.join(PUB, OUT_CSS), css);
await writeFile(path.join(ROOT, "src", "content", "bombay-babu", "global-css.json"), JSON.stringify([OUT_CSS], null, 1) + "\n");
console.log(`${local.length} stylesheets, ${(before / 1024).toFixed(0)} KB → ${OUT_CSS} ${(css.length / 1024).toFixed(0)} KB`);

// Per-page Elementor stylesheets (~20 small post-*.css files per page) → one file per page.
// Not purged: they hold only that page's rules. SitePage reads the map from page-css.json.

const pagesDir = path.join(ROOT, "src", "content", "bombay-babu", "pages");
const pageOut = path.join(PUB, "sites", "bombay-babu", "page-css");
await mkdir(pageOut, { recursive: true });
const map = {};
let pageFiles = 0;
for (const name of await readdir(pagesDir)) {
  if (!name.endsWith(".json")) continue;
  const page = JSON.parse(await readFile(path.join(pagesDir, name), "utf8"));
  const chunks = [];
  for (const url of page.css ?? []) {
    try {
      const css = (await readFile(path.join(PUB, url), "utf8")).replace(/@charset[^;]+;/gi, "");
      chunks.push(`/* ${path.basename(url)} */\n${closeBlocks(absolutize(css, url))}`);
      pageFiles++;
    } catch {
      /* not mirrored */
    }
  }
  if (!chunks.length) continue;
  const slug = name.replace(/\.json$/, "");
  const file = `${encodeURIComponent(slug).replace(/%/g, "_")}.css`;
  await writeFile(path.join(pageOut, file), chunks.join("\n"));
  map[slug] = `/sites/bombay-babu/page-css/${file}`;
}
await writeFile(path.join(ROOT, "src", "content", "bombay-babu", "page-css.json"), JSON.stringify(map, null, 1) + "\n");
console.log(`page css: ${pageFiles} files → ${Object.keys(map).length} (one per page)`);
