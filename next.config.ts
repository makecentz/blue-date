import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : "";
const live = supabase.replace(/^http/, "ws");

// Next.js needs inline scripts on prerendered pages. Scripts, frames and
// connections from any other site are refused.
const policy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (dev ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}`,
  `media-src 'self' blob: ${supabase}`,
  "font-src 'self'",
  `connect-src 'self' ${supabase} ${live}` + (dev ? " ws:" : ""),
  "worker-src 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  // Forms can redirect to Stripe, and staff open private documents from storage.
  `form-action 'self' https://checkout.stripe.com https://billing.stripe.com https://verify.stripe.com ${supabase}`,
  "frame-ancestors 'none'",
]
  .map((rule) => rule.trim())
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: policy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Calls and voice notes use the camera and microphone. Google Play billing uses payment.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), payment=(self), geolocation=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Only the owner's homepage picture is resized. Member photos never pass through the image optimizer.
  images: { remotePatterns: supabase ? [new URL("/storage/v1/object/public/photos/home/**", supabase)] : [] },
  // Keep the readable source out of the browser's developer tools.
  productionBrowserSourceMaps: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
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
