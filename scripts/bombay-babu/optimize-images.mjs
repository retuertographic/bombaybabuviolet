// Convert the mirrored JPG/PNG uploads to WebP and point the content and stylesheets at them.
//
// Usage: node scripts/bombay-babu/optimize-images.mjs
// Run after download.py (re-running is safe: existing WebP files are kept).
//
// - Writes <name>.webp next to each image (max 1920 px wide, quality 78) when it is smaller.
// - Rewrites references in src/content/bombay-babu/**/*.json and public/sites/bombay-babu/**/*.css.
// - Writes src/content/bombay-babu/image-sizes.json ({ "/sites/...webp": [w, h] }) so <img> tags get
//   width/height (no layout shift).
// The original files stay on disk: og:image and anything outside the site may still use them.
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const PUB = path.join(ROOT, "public");
const UPLOADS = path.join(PUB, "sites", "bombay-babu", "wp-content", "uploads");
const CONTENT = path.join(ROOT, "src", "content", "bombay-babu");
const MAX_WIDTH = 1920;

async function* walk(dir, test) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p, test);
    else if (test(entry.name)) yield p;
  }
}

const toUrl = (p) => "/" + path.relative(PUB, p).split(path.sep).join("/");
const swap = new Map(); // original url -> webp url
const sizes = {};

let saved = 0;
for await (const file of walk(UPLOADS, (n) => /\.(jpe?g|png)$/i.test(n))) {
  const out = file.replace(/\.(jpe?g|png)$/i, ".webp");
  const exists = await stat(out).catch(() => null);
  if (!exists) {
    const img = sharp(file, { failOn: "none" });
    const meta = await img.metadata();
    const buf = await img
      .resize({ width: Math.min(meta.width ?? MAX_WIDTH, MAX_WIDTH), withoutEnlargement: true })
      .webp({ quality: 78, effort: 5 })
      .toBuffer();
    const orig = (await stat(file)).size;
    if (buf.length >= orig) continue; // keep the original when WebP does not help
    await writeFile(out, buf);
    saved += orig - buf.length;
  }
  const meta = await sharp(out).metadata();
  swap.set(toUrl(file), toUrl(out));
  sizes[toUrl(out)] = [meta.width, meta.height];
}
console.log(`webp: ${swap.size} images, ${(saved / 1048576).toFixed(1)} MB saved this run`);

// URLs appear plain in JSON/CSS, and JSON-escaped ("\/") inside data-settings strings.
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const urls = [...swap.keys()].sort((a, b) => b.length - a.length);
const pattern = new RegExp(urls.map((u) => escapeRe(u.slice(1))).join("|"), "g");
function rewrite(text) {
  let n = 0;
  const outText = text.replace(pattern, (m) => {
    n++;
    return swap.get("/" + m).slice(1);
  });
  return [outText, n];
}

let files = 0;
let refs = 0;
const targets = [walk(CONTENT, (n) => n.endsWith(".json") && n !== "image-sizes.json"), walk(path.join(PUB, "sites", "bombay-babu"), (n) => n.endsWith(".css"))];
for (const gen of targets) {
  for await (const file of gen) {
    const text = await readFile(file, "utf8");
    const [next, n] = rewrite(text);
    if (n) {
      await writeFile(file, next);
      files++;
      refs += n;
    }
  }
}
await writeFile(path.join(CONTENT, "image-sizes.json"), JSON.stringify(sizes));
console.log(`rewrote ${refs} references in ${files} files`);
