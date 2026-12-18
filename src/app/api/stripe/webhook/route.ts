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
  // Skip events we've already handled (Stripe retries)
  const { error: dupe } = await db.from("stripe_events").insert({ id: event.id, type: event.type });
  if (dupe) return NextResponse.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        const userId = s.metadata?.user_id;
        const item = s.metadata?.item;
        if (s.mode === "payment" && userId && item && item in COIN_PACKS && s.payment_status === "paid") {
          const pack = COIN_PACKS[item as CoinPackKey];
          await db.rpc("credit_coins", { uid: userId, amount: pack.coins, reason: `purchase_${item}`, stripe_ref: s.id });
          const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id;
          await recordCommission(db, userId, pi ?? s.id, "coins", s.amount_total ?? 0);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = sub.metadata?.user_id ?? (await userFromCustomer(db, sub.customer));
        if (!userId) break;
        const priceId = sub.items.data[0]?.price.id;
        const plan = (Object.keys(PLANS) as PlanKey[]).find((k) => process.env[PLANS[k].envPrice] === priceId);
        const active = event.type !== "customer.subscription.deleted" && ["active", "trialing", "past_due"].includes(sub.status);
        await db.from("profiles").update({ tier: active && plan ? PLANS[plan].tier : "free" }).eq("id", userId);
        break;
      }
      case "invoice.paid": {
        const inv = event.data.object as Stripe.Invoice;
        if (!inv.amount_paid) break;
        const userId = await userFromCustomer(db, inv.customer);
        if (!userId) break;
        // Monthly coin allowance for Deluxe and VIP
        const { data: p } = await db.from("profiles").select("tier").eq("id", userId).maybeSingle();
        const linePrice = inv.lines.data[0]?.pricing?.price_details?.price;
        const priceId = typeof linePrice === "string" ? linePrice : linePrice?.id;
        const plan = (Object.keys(PLANS) as PlanKey[]).find((k) => process.env[PLANS[k].envPrice] === priceId);
        const tier = (plan ? PLANS[plan].tier : p?.tier) as string | undefined;
        if (tier === "deluxe" || tier === "vip") {
          await db.rpc("credit_coins", { uid: userId, amount: MONTHLY_PLAN_COINS[tier], reason: `plan_${tier}_monthly`, stripe_ref: inv.id });
        }
        await recordCommission(db, userId, inv.id!, "subscription", inv.amount_paid);
        break;
      }
      case "identity.verification_session.verified": {
        const vs = event.data.object as Stripe.Identity.VerificationSession;
        const userId = vs.metadata?.user_id ?? vs.client_reference_id;
        if (userId) await db.from("profiles").update({ id_verified: true }).eq("id", userId);
        break;
      }
      case "charge.refunded": {
        const ch = event.data.object as Stripe.Charge;
        // Reverse unpaid coin-pack commissions on refund. Subscription refunds are
        // caught by the 30-day hold and reviewed in the admin area.
        const pi = typeof ch.payment_intent === "string" ? ch.payment_intent : ch.payment_intent?.id;
        if (pi) await db.from("commissions").update({ status: "reversed" }).eq("stripe_ref", pi).neq("status", "paid");
        break;
      }
    }
  } catch (e) {
    // Let Stripe retry
    await db.from("stripe_events").delete().eq("id", event.id);
    console.error("stripe webhook failed", event.type, e);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

type Db = ReturnType<typeof createServiceClient>;

async function userFromCustomer(db: Db, customer: string | Stripe.Customer | Stripe.DeletedCustomer | null) {
  const id = typeof customer === "string" ? customer : customer?.id;
  if (!id) return null;
  const { data } = await db.from("profiles").select("id").eq("stripe_customer_id", id).maybeSingle();
  return data?.id ?? null;
}

/** Give the referring creator their share, if the member came from a creator link within the window. */
async function recordCommission(db: Db, userId: string, ref: string, kind: "subscription" | "coins", amountCents: number) {
  if (!amountCents) return;
  const { data: p } = await db.from("profiles").select("referred_by, referred_at").eq("id", userId).maybeSingle();
  if (!p?.referred_by) return;
  const { data: c } = await db.from("creators").select("id, commission_rate, commission_months, active").eq("id", p.referred_by).maybeSingle();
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
  );
}
