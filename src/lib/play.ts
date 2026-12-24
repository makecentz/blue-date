import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export const PLAY_PACKAGE = "com.ecomex.bluedate";

/** Google no longer keeps a purchase, because it ended long ago. */
export class PlayGone extends Error {}

type Plan = { tier: "deluxe" | "vip"; price: string };
type Pack = { coins: number; price: string };
export type PlayContext = {
  db: SupabaseClient;
  /** Calls the Google Play Developer API below this app's purchases path. */
  google: (path: string, method?: "GET" | "POST") => Promise<unknown>;
  /** The tier a member still pays for through Stripe, if any. */
  stripeTier: (customer: string | null) => Promise<string | null>;
  commission: (member: string, ref: string, kind: "subscription" | "coins", cents: number) => Promise<void>;
  plans: Record<string, Plan>;
  packs: Record<string, Pack>;
  planCoins: Record<Plan["tier"], number>;
};
export type PlayResult = "done" | "pending" | "ignored" | "other-account";

type Subscription = {
  subscriptionState?: string;
  acknowledgementState?: string;
  linkedPurchaseToken?: string;
  testPurchase?: object;
  externalAccountIdentifiers?: { obfuscatedExternalAccountId?: string };
  lineItems?: { productId?: string; expiryTime?: string; latestSuccessfulOrderId?: string }[];
};
type Product = {
  purchaseState?: number;
  consumptionState?: number;
  purchaseType?: number;
  orderId?: string;
  quantity?: number;
  obfuscatedExternalAccountId?: string;
};

// A canceled membership keeps access until it expires.
const ENTITLED = ["ACTIVE", "IN_GRACE_PERIOD", "CANCELED"].map((s) => "SUBSCRIPTION_STATE_" + s);
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const cents = (price: string) => Math.round(Number(price.replace("$", "")) * 100);
const receipt = (order: string) => "play:" + order;

export const validPlayToken = (token: unknown): token is string =>
  typeof token === "string" && /^[\w.\-]{10,2000}$/.test(token);

async function customerOf(db: SupabaseClient, member: string) {
  const { data } = await db
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", member)
    .maybeSingle<{ stripe_customer_id: string | null }>()
    .throwOnError();
  return data;
}

async function stored(db: SupabaseClient, token: string | undefined) {
  if (!token) return null;
  const { data } = await db
    .from("blue_date_play_subscriptions")
    .select("member,product")
    .eq("token", token)
    .maybeSingle<{ member: string; product: string }>()
    .throwOnError();
  return data;
}

/** Copies a membership's current state from Google. `buyer` is set when a signed-in member asks. */
export async function syncPlaySubscription(ctx: PlayContext, token: string, buyer?: string): Promise<PlayResult> {
  const { db } = ctx;
  const known = await stored(db, token);
  let sub: Subscription = {};
  try {
    sub = (await ctx.google("subscriptionsv2/tokens/" + encodeURIComponent(token))) as Subscription;
  } catch (error) {
    // Google forgets old purchases. That only matters if one is still marked as active here.
    if (!(error instanceof PlayGone) || !known) throw error;
  }
  const line = sub.lineItems?.find((item) => item.productId && Object.hasOwn(ctx.plans, item.productId));
  const product = line?.productId ?? known?.product;
  if (!product || !Object.hasOwn(ctx.plans, product)) return "ignored";

  // Version 1.2.0 of the app's billing library can't attach an account ID, so a purchase belongs to the
  // first member who presents it. Restarted memberships link back to the earlier purchase.
  const member =
    sub.externalAccountIdentifiers?.obfuscatedExternalAccountId ??
    known?.member ??
    (await stored(db, sub.linkedPurchaseToken))?.member ??
    buyer;
  if (!member || !uuid.test(member)) return "ignored";
  if (buyer && member !== buyer) return "other-account";
  if (sub.subscriptionState === "SUBSCRIPTION_STATE_PENDING") return "pending";
  const profile = await customerOf(db, member);
  if (!profile) return "ignored";

  const expires = line?.expiryTime ?? null;
  const entitled =
    ENTITLED.includes(sub.subscriptionState ?? "") && expires !== null && Date.parse(expires) > Date.now();
  const plan = ctx.plans[product];
  const order = line?.latestSuccessfulOrderId;
  await db
    .rpc("blue_date_apply_play_subscription", {
      purchase: token,
      owner_id: member,
      item: product,
      is_entitled: entitled,
      expires,
      order_ref: order ? receipt(order) : null,
      linked: sub.linkedPurchaseToken ?? null,
      plan_coins: ctx.planCoins[plan.tier],
      plan_months: product === "deluxe_6mo" ? 6 : 1,
      fallback_tier: entitled ? null : await ctx.stripeTier(profile.stripe_customer_id),
    })
    .throwOnError();
  if (!entitled) return "ignored";
  if (order && !sub.testPurchase) await ctx.commission(member, receipt(order), "subscription", cents(plan.price));
  // Google refunds a purchase that isn't acknowledged within three days.
  if (sub.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING")
    await ctx.google(`subscriptions/${product}/tokens/${encodeURIComponent(token)}:acknowledge`, "POST");
  return "done";
}

/** Adds a coin pack once, then marks it used so it can be bought again. */
export async function syncPlayCoins(
  ctx: PlayContext,
  product: string,
  token: string,
  buyer?: string,
): Promise<PlayResult> {
  if (!Object.hasOwn(ctx.packs, product)) return "ignored";
  const path = `products/${product}/tokens/${encodeURIComponent(token)}`;
  const purchase = (await ctx.google(path)) as Product;
  const pack = ctx.packs[product];
  // Promotional purchases have no order number.
  const ref = receipt(purchase.orderId ?? createHash("sha256").update(token).digest("hex"));
  const { data: credited } = await ctx.db
    .from("coin_ledger")
    .select("user_id")
    .eq("ref", ref)
    .maybeSingle<{ user_id: string }>()
    .throwOnError();
  const member = purchase.obfuscatedExternalAccountId ?? credited?.user_id ?? buyer;
  if (!member || !uuid.test(member)) return "ignored";
  if (buyer && member !== buyer) return "other-account";
  if (purchase.purchaseState === 2) return "pending";
  if (purchase.purchaseState !== 0) return "ignored";
  if (!(await customerOf(ctx.db, member))) return "ignored";

  const quantity = purchase.quantity ?? 1;
  await ctx.db
    .rpc("credit_coins", { uid: member, amount: pack.coins * quantity, reason: "purchase_" + product, stripe_ref: ref })
    .throwOnError();
  // Google sets purchaseType only for test, promotional and rewarded purchases.
  if (purchase.purchaseType === undefined) await ctx.commission(member, ref, "coins", cents(pack.price) * quantity);
  if (purchase.consumptionState !== 1) await ctx.google(path + ":consume", "POST");
  return "done";
}

/** Takes back unused coins and the creator's share after a full refund or chargeback. */
async function reversePlayOrder(ctx: PlayContext, order: string) {
  const ref = receipt(order);
  const { data } = await ctx.db.from("coin_ledger").select("id").eq("ref", ref).limit(1).throwOnError();
  if (!data?.length) return;
  await ctx.db.rpc("apply_refund", { receipt_id: ref, commission_id: ref, paid: 1, returned: 1 }).throwOnError();
}

type Notification = {
  packageName?: string;
  subscriptionNotification?: { purchaseToken?: string };
  oneTimeProductNotification?: { purchaseToken?: string; sku?: string };
  voidedPurchaseNotification?: { purchaseToken?: string; orderId?: string; productType?: number; refundType?: number };
};

/** Google's messages say only that something changed, so every branch looks up the current state. */
export async function handlePlayNotification(ctx: PlayContext, note: Notification) {
  if (note.packageName !== PLAY_PACKAGE) return;
  const { subscriptionNotification: sub, oneTimeProductNotification: coins, voidedPurchaseNotification: voided } = note;
  try {
    if (validPlayToken(sub?.purchaseToken)) await syncPlaySubscription(ctx, sub.purchaseToken);
    if (coins?.sku && validPlayToken(coins.purchaseToken)) await syncPlayCoins(ctx, coins.sku, coins.purchaseToken);
    if (voided) {
      if (voided.orderId && voided.refundType !== 2) await reversePlayOrder(ctx, voided.orderId);
      if (voided.productType === 1 && validPlayToken(voided.purchaseToken))
        await syncPlaySubscription(ctx, voided.purchaseToken);
    }
  } catch (error) {
    // Retrying cannot help when Google no longer has the purchase.
    if (!(error instanceof PlayGone)) throw error;
  }
}
