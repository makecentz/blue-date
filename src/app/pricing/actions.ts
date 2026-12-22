"use server";
import { redirect } from "next/navigation";
import { COIN_PACKS, PLANS, type CoinPackKey, type PlanKey } from "@/lib/plans";
import { getSession } from "@/lib/session";
import { getStripe, siteUrl } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase/server";

async function ensureCustomer(userId: string, email: string | undefined, existing: string | null) {
  if (existing) return existing;
  const stripe = getStripe();
  const customer = await stripe.customers.create({ email, metadata: { user_id: userId } }, { idempotencyKey: `blue-customer-${userId}` });
  await createServiceClient().from("profiles").update({ stripe_customer_id: customer.id }).eq("id", userId).select("id").single().throwOnError();
  return customer.id;
}

export async function startCheckout(formData: FormData) {
  const item = String(formData.get("item"));
  const { user, profile } = await getSession();
  if (!user) redirect(`/login?next=/pricing`);
  if (!profile) redirect("/onboarding");

  if (profile.status !== "approved") redirect("/pending");
  const isPlan = Object.hasOwn(PLANS, item);
  if (isPlan && profile.tier !== "free") return openBillingPortal();
  const isCoins = Object.hasOwn(COIN_PACKS, item);
  if (!isPlan && !isCoins) redirect("/pricing");
  const priceEnv = isPlan ? PLANS[item as PlanKey].envPrice : COIN_PACKS[item as CoinPackKey].envPrice;
  const price = process.env[priceEnv];
  if (!price) throw new Error(`${priceEnv} is not set`);

  const stripe = getStripe();
  const customer = await ensureCustomer(user.id, user.email, profile.stripe_customer_id);
  const metadata = { user_id: user.id, item };
  const session = await stripe.checkout.sessions.create({
    mode: isPlan ? "subscription" : "payment",
    customer,
    line_items: [{ price, quantity: 1 }],
    client_reference_id: user.id,
    metadata,
    ...(isPlan ? { subscription_data: { metadata } } : { payment_intent_data: { metadata } }),
    allow_promotion_codes: true,
    success_url: `${siteUrl()}/account?checkout=success`,
    cancel_url: `${siteUrl()}/pricing`,
  });
  redirect(session.url!);
}

export async function openBillingPortal() {
  const { user, profile } = await getSession();
  if (!user || !profile?.stripe_customer_id) redirect("/pricing");
  const session = await getStripe().billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${siteUrl()}/account`,
  });
  redirect(session.url);
}
