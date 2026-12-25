import { siteUrl } from "@/lib/stripe";

// The standard place security researchers look for a contact (RFC 9116).
export function GET() {
  const site = new URL(siteUrl()).origin;
  const expires = new Date(Date.now() + 180 * 86400000).toISOString();
  return new Response(
    [
      `Contact: ${site}/support?topic=Safety`,
      `Expires: ${expires}`,
      `Policy: ${site}/security`,
      "Preferred-Languages: en",
      "",
    ].join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
