import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Blue Date",
    short_name: "Blue Date",
    description: "Dating for blue collar pros and the people who value them.",
    // Keep the installed PWA identity stable as the entry screen changes.
    id: "/discover",
    start_url: "/home",
    scope: "/",
    shortcuts: [
      { name: "Messages", url: "/matches" },
      { name: "Likes", url: "/likes" },
      { name: "Plans", url: "/plans" },
    ],
    display: "standalone",
    background_color: "#f5f8ff",
    theme_color: "#f5f8ff",
    icons: [
      { src: "/brand/blue-date-app.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
