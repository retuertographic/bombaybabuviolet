import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  // Source URLs all end in "/"; keep them identical.
  trailingSlash: true,
};

export default nextConfig;
