"use server";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { isReviewerEmail, reviewerToken } from "@/lib/reviewer";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { emailContent } from "./email-content";

const unavailable = "We couldn't send a sign-in link. Please try again later.";

/** Signs in the single app store review account. Off unless it is configured. */
export async function signInReviewer(email: string, password: string) {
  try {
    const token = await reviewerToken(email, password, createServiceClient);
    if (!token) return false;
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type: "email", token_hash: token });
    return !error && Boolean(data.session);
  } catch (error) {
    console.error("Reviewer sign-in failed", error instanceof Error ? error.name : "unknown");
    return false;
  }
}

export async function requestEmail(input: string) {
  if (isReviewerEmail(input)) return "reviewer";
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
    const { message, codeLength } = emailContent(link.href, data.properties.email_otp, redirectTo.origin);
    stage = "delivery";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        from: "Blue Date <" + from + ">", to: [email], ...message,
      }),
    });
    if (!response.ok) {
      console.error("Resend delivery request failed", response.status);
      return unavailable;
    }
    return { codeLength };
  } catch (error) {
    console.error("Email request failed", stage, error instanceof Error ? error.name : "unknown");
    return unavailable;
  }
}
