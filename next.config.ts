import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Member pages are per-user and read auth cookies, so they render on each request.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
