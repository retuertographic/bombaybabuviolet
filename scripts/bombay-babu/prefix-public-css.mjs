// Prefix root-relative /sites/bombay-babu/ URLs inside the mirrored stylesheets
// with NEXT_PUBLIC_BASE_PATH, for sub-path deployments (GitHub Pages).
// Run in CI before `next build`; it edits files under public/ in place.
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
if (!base) process.exit(0);
const root = path.join(process.cwd(), "public", "sites", "bombay-babu");

async function* cssFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* cssFiles(p);
    else if (entry.name.endsWith(".css")) yield p;
  }
}

let changed = 0;
for await (const file of cssFiles(root)) {
  const css = await readFile(file, "utf8");
  const next = css.replace(/(?<![\w/-])\/sites\/bombay-babu\//g, `${base}/sites/bombay-babu/`);
  if (next !== css) {
    await writeFile(file, next);
    changed++;
  }
}
console.log(`prefixed ${changed} stylesheets with ${base}`);
