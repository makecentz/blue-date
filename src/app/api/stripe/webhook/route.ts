import type Stripe from "stripe";
import { NextResponse, type NextRequest } from "next/server";
import { COIN_PACKS, MONTHLY_PLAN_COINS, PLANS, type CoinPackKey, type PlanKey } from "@/lib/plans";
import { getStripe } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const signature = request.headers.get("stripe-signature");
  const body = await request.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  const db = createServiceClient();
  try {
    const { data: processed } = await db.from("stripe_events").select("id").eq("id", event.id).maybeSingle().throwOnError();
    if (processed) return NextResponse.json({ received: true });
    switch (event.type) {
      case "checkout.session.async_payment_succeeded":
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        const userId = s.metadata?.user_id;
        const item = s.metadata?.item;
        if (s.mode === "payment" && userId && item && item in COIN_PACKS && s.payment_status === "paid") {
          const pack = COIN_PACKS[item as CoinPackKey];
          await db.rpc("credit_coins", { uid: userId, amount: pack.coins, reason: `purchase_${item}`, stripe_ref: s.id }).throwOnError();
          const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
          await recordCommission(db, userId, pi ?? s.id, "coins", s.amount_total ?? 0);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = await stripe.subscriptions.retrieve(event.data.object.id);
        const userId = sub.metadata?.user_id ?? (await userFromCustomer(db, sub.customer));
        if (!userId) throw new Error("Missing customer mapping");
        const priceId = sub.items.data[0]?.price.id;
        const plan = (Object.keys(PLANS) as PlanKey[]).find((k) => process.env[PLANS[k].envPrice] === priceId);
        const active = event.type !== "customer.subscription.deleted" && ["active", "trialing", "past_due"].includes(sub.status);
        const { data: updated } = await db.from("profiles").update({ tier: active && plan ? PLANS[plan].tier : "free" }).eq("id", userId).select("id").maybeSingle().throwOnError();
        // Deleting an account cancels its subscription, so the profile may already be gone.
        if (!updated && sub.status !== "canceled") throw new Error("Missing member for subscription");
        break;
      }
      case "invoice.paid": {
        const inv = event.data.object as Stripe.Invoice;
        if (!inv.amount_paid) break;
        const userId = await userFromCustomer(db, inv.customer);
        if (!userId) throw new Error("Missing customer mapping");
        if (!["subscription_create", "subscription_cycle"].includes(inv.billing_reason ?? "")) break;
        // Monthly coin allowance for Deluxe and VIP

        const linePrice = inv.lines.data[0]?.pricing?.price_details?.price;
        const priceId = typeof linePrice === "string" ? linePrice : linePrice?.id;
        const plan = (Object.keys(PLANS) as PlanKey[]).find((k) => process.env[PLANS[k].envPrice] === priceId);
        if (!plan) throw new Error("Unknown subscription price");
        const tier = PLANS[plan].tier;
        if (plan === "deluxe_6mo") {
          await db.rpc("schedule_allowances", {
            uid: userId, invoice: inv.id, starts: new Date(inv.lines.data[0].period.start * 1000).toISOString(),
          }).throwOnError();
        }
        if (tier === "deluxe" || tier === "vip") {
          await db.rpc("credit_coins", { uid: userId, amount: MONTHLY_PLAN_COINS[tier], reason: `plan_${tier}_monthly`, stripe_ref: inv.id }).throwOnError();
        }
        await recordCommission(db, userId, inv.id!, "subscription", inv.amount_paid);
        break;
      }
      case "identity.verification_session.verified": {
        const vs = event.data.object as Stripe.Identity.VerificationSession;
        const userId = vs.metadata?.user_id ?? vs.client_reference_id;
        if (userId) await db.from("profiles").update({ id_verified: true }).eq("id", userId).select("id").single().throwOnError();
        break;
      }
      case "charge.refunded": {
        const ch = event.data.object as Stripe.Charge;
        const pi = typeof ch.payment_intent === "string" ? ch.payment_intent : ch.payment_intent?.id;
        if (!pi) break;
        const payments = await stripe.invoicePayments.list({ payment: { type: "payment_intent", payment_intent: pi } });
        const invoice = payments.data[0]?.invoice;
        const invoiceId = typeof invoice === "string" ? invoice : invoice?.id;
        const receipt = invoiceId ?? (await stripe.checkout.sessions.list({ payment_intent: pi })).data[0]?.id;
        if (!receipt) break;
        // A refund after account deletion has no coins left to adjust.
        const { data: credited } = await db.from("coin_ledger").select("id").eq("ref", receipt).limit(1).throwOnError();
        if (!credited?.length && ch.customer && !(await userFromCustomer(db, ch.customer as string))) break;
        await db.rpc("apply_refund", {
          receipt_id: receipt, commission_id: invoiceId ?? pi, paid: ch.amount, returned: ch.amount_refunded,
        }).throwOnError();
        break;
      }
    }
    await db.from("stripe_events").upsert({ id: event.id, type: event.type }, { ignoreDuplicates: true }).throwOnError();
  } catch (e) {

    console.error("stripe webhook failed", event.type, e);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

type Db = ReturnType<typeof createServiceClient>;

async function userFromCustomer(db: Db, customer: string | Stripe.Customer | Stripe.DeletedCustomer | null) {
  const id = typeof customer === "string" ? customer : customer?.id;
  if (!id) return null;
  const { data } = await db.from("profiles").select("id").eq("stripe_customer_id", id).maybeSingle().throwOnError();
  return data?.id ?? null;
}

/** Give the referring creator their share, if the member came from a creator link within the window. */
async function recordCommission(db: Db, userId: string, ref: string, kind: "subscription" | "coins", amountCents: number) {
  if (!amountCents) return;
  const { data: p } = await db.from("profiles").select("referred_by, referred_at").eq("id", userId).maybeSingle().throwOnError();
  if (!p?.referred_by) return;
  const { data: c } = await db.from("creators").select("id, commission_rate, commission_months, active").eq("id", p.referred_by).maybeSingle().throwOnError();
  if (!c?.active) return;
  const windowEnd = new Date(p.referred_at ?? 0);
  windowEnd.setMonth(windowEnd.getMonth() + c.commission_months);
  if (new Date() > windowEnd) return;
  await db.from("commissions").upsert(
    {
      creator_id: c.id,
      member_id: userId,
      stripe_ref: ref,
      kind,
      amount_cents: amountCents,
      commission_cents: Math.floor(amountCents * Number(c.commission_rate)),
    },
    { onConflict: "stripe_ref", ignoreDuplicates: true },
  ).throwOnError();
}
