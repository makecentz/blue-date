"use server";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/server";

const unavailable = "We couldn't send a sign-in link. Please try again later.";

export async function requestEmail(input: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const testRecipient = process.env.RESEND_TEST_RECIPIENT;
  if (!apiKey && !from && !testRecipient) return "default";
  if (!apiKey || !from || !process.env.NEXT_PUBLIC_SITE_URL) return unavailable;
  if (typeof input !== "string") return "Enter a valid email address.";
  const email = input.trim().toLowerCase();
  if (email.length > 254 || !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email))
    return "Enter a valid email address.";
  if ((testRecipient || from.endsWith("@resend.dev")) && email !== testRecipient)
    return "Sign-in is limited to the beta owner while we set up email delivery.";

  let stage = "configuration";
  try {
    const redirectTo = new URL("/auth/confirm", process.env.NEXT_PUBLIC_SITE_URL);
    if (redirectTo.protocol !== "https:") return unavailable;
    const ip = (await headers()).get("x-vercel-forwarded-for") || "unknown";
    const hash = (value: string) => createHmac("sha256", apiKey).update(value).digest("hex");
    const db = createServiceClient();
    stage = "reservation";
    const reservation = await db.rpc("reserve_blue_date_email", {
      recipient_key: hash(email), network_key: hash(ip),
    });
    if (reservation.error) {
      console.error("Email reservation failed", reservation.error.code);
      return unavailable;
    }
    if (!reservation.data) return "Too many requests. Wait at least a minute before trying again.";
    stage = "generation";
    const { data, error } = await db.auth.admin.generateLink({
      type: "magiclink", email,
      options: { data: { signup_source: "blue-date" }, redirectTo: redirectTo.href },
    });
    if (error || data.user.email?.toLowerCase() !== email) {
      console.error("Email link generation failed", error?.status);
      return unavailable;
    }
    stage = "validation";
    const link = new URL(data.properties.action_link);
    if (link.origin !== new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin ||
        link.searchParams.get("redirect_to") !== redirectTo.href) return unavailable;
    const safeLink = link.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
    // Unique subjects keep Gmail from hiding a fresh link in an older thread.
    const requested = new Date().toISOString().replace("T", " ").slice(0,19) + " UTC";
    const note = "Use the latest link only. Never forward this email. If you didn't request it, you can ignore it.";
    stage = "delivery";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        from: "Blue Date <" + from + ">", to: [email], subject: "Your Blue Date sign-in link · " + requested,
        text: "Sign-in requested " + requested + "\n\nContinue to Blue Date: " + link.href + "\n\n" + note,
        html: '<main style="font:16px Arial;color:#102344;max-width:480px;margin:auto;padding:28px">' +
          '<h1>Blue Date</h1><p>Confirm your email to join or sign in.</p><p>Requested ' + requested + '</p>' +
          '<p><a style="display:inline-block;padding:16px 24px;background:#1756df;color:white;border-radius:24px" href="' +
          safeLink + '">Continue to Blue Date</a></p><p>' + note + '</p></main>',
      }),
    });
    if (!response.ok) {
      console.error("Resend delivery request failed", response.status);
      return unavailable;
    }
    return null;
  } catch (error) {
    console.error("Email request failed", stage, error instanceof Error ? error.name : "unknown");
    return unavailable;
  }
}
