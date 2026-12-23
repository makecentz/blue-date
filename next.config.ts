import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the bottom navigation reachable in the Android emulator.
  devIndicators: false,
  experimental: { optimizePackageImports: ["@phosphor-icons/react", "@phosphor-icons/react/ssr"] },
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
