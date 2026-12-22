export function digestEnabled() {
  return Boolean(
    process.env.BLUE_DATE_DIGEST_ENABLED === "true" &&
      process.env.CRON_SECRET &&
      process.env.RESEND_API_KEY &&
      process.env.RESEND_FROM_EMAIL &&
      process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://"),
  );
}
