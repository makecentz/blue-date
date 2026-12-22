import "server-only";
import { timingSafeEqual } from "node:crypto";

export function cronConfigured() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && /^[!-~]{32,}$/.test(process.env.CRON_SECRET ?? ""));
}

export function authorizedJob(request: Request) {
  if (!cronConfigured()) return false;
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + process.env.CRON_SECRET);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

const address = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

export function digestEnabled() {
  const sender = process.env.RESEND_FROM_EMAIL ?? "";
  const test = process.env.RESEND_TEST_RECIPIENT;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (
    process.env.BLUE_DATE_DIGEST_ENABLED !== "true" ||
    !cronConfigured() ||
    !/^re_[A-Za-z0-9_-]{12,}$/.test(process.env.RESEND_API_KEY ?? "") ||
    !address.test(sender) ||
    (test && !address.test(test)) ||
    (/@resend\.dev$/i.test(sender) && !test) ||
    !site
  )
    return false;
  try {
    const base = new URL(site);
    return base.protocol === "https:" && (site === base.origin || site === base.origin + "/");
  } catch {
    return false;
  }
}

export function canReceiveDigest(email?: string) {
  const test = process.env.RESEND_TEST_RECIPIENT;
  return Boolean(email && address.test(email) && (!test || email.toLowerCase() === test.toLowerCase()) && digestEnabled());
}
