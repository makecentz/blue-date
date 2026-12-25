"use server";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getStripe, siteUrl } from "@/lib/stripe";

/** Start a Stripe Identity check: photo ID plus a live selfie that must match it. */
export async function startIdVerification() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login?next=/pending");
  if (!profile) redirect("/onboarding");
  if (profile.status === "banned" || profile.status === "rejected") redirect("/pending");
  if (profile.id_verified) redirect(profile.status === "approved" ? "/account" : "/pending");
  if (!process.env.STRIPE_SECRET_KEY) redirect("/verify");

  const session = await getStripe().identity.verificationSessions.create({
    type: "document",
    client_reference_id: user.id,
    metadata: { user_id: user.id },
    options: {
      document: {
        allowed_types: ["driving_license", "id_card", "passport"],
        require_live_capture: true,
        require_matching_selfie: true,
      },
    },
    return_url: `${siteUrl()}/verify/done`,
  });
  redirect(session.url!);
}
