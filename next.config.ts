import type { NextConfig } from "next";

// GitHub Pages build: static export served from /<repo>/ (see .github/workflows/pages.yml).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  output: staticExport ? "export" : "standalone",
  basePath: basePath || undefined,
  // Source URLs all end in "/"; keep them identical.
  trailingSlash: true,
  images: { unoptimized: staticExport },
  // app/global-not-found.tsx: the root layout lives inside the catch-all segment (per-page <html lang>).
  experimental: { globalNotFound: true },
};

export default nextConfig;
