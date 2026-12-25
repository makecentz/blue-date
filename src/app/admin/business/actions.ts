"use server";

import { revalidatePath } from "next/cache";
import { getStaffSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import { PLANS, COIN_PACKS } from "@/lib/plans";
import type { HomepageCopy } from "@/lib/homepage-copy";

async function owner() {
  const { staff, needsMfa } = await getStaffSession();
  if (!staff || needsMfa || staff.staff_role !== "owner") throw new Error("Access denied");
  return { db: createServiceClient(), actor: staff.id };
}

const homeImage = /^home\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\.jpg$/;

/** A one-time upload link for a new homepage picture. Nothing changes until the owner publishes. */
export async function homepageImageTicket() {
  const { db } = await owner();
  const path = "home/" + crypto.randomUUID() + ".jpg";
  const { data, error } = await db.storage.from("photos").createSignedUploadUrl(path);
  return error ? null : { path, token: data.token };
}

export async function publish(copy: HomepageCopy, version: number) {
  const { db, actor } = await owner();
  if (
    !Number.isSafeInteger(version) ||
    !copy ||
    [copy.headline, copy.intro, copy.announcement].some(
      (value, i) =>
        value !== null && (typeof value !== "string" || value.length > [72, 260, 128][i] || /[<>]/.test(value)),
    )
  )
    return "Use plain text and stay within each field’s limit.";
  const current = await db.from("blue_date_homepage").select("image").single<{ image: string | null }>();
  if (current.error) return "Couldn’t publish the homepage. Try again.";
  const previous = current.data.image;
  if (copy.image !== null && copy.image !== previous) {
    if (typeof copy.image !== "string" || !homeImage.test(copy.image)) return "Choose the picture again.";
    const { data: file } = await db.storage.from("photos").info(copy.image);
    if (file?.contentType !== "image/jpeg" || !file.size) return "The picture didn’t upload. Try again.";
  }
  const { error } = await db.rpc("blue_date_publish_homepage", {
    owner_id: actor,
    prior_revision: version,
    heading: copy.headline,
    summary: copy.intro,
    banner: copy.announcement,
    picture: copy.image,
  });
  if (error?.message.includes("STALE_COPY"))
    return "Another update was published. Refresh and check the current text.";
  if (error) return "Couldn’t publish the homepage. Try again.";
  // The replaced picture is no longer shown anywhere.
  if (previous && previous !== copy.image) await db.storage.from("photos").remove([previous]);
  revalidatePath("/");
  revalidatePath("/admin/business");
  return null;
}

export async function grantPromotion(
  target: string,
  kind: string,
  amount: number,
  note: string,
  requestId: string,
) {
  const { db, actor } = await owner();
  const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
  if (
    !uuid.test(target) ||
    !uuid.test(requestId) ||
    target === actor ||
    target === process.env.BLUE_DATE_OWNER_ID ||
    typeof note !== "string" ||
    note.trim().length < 8 ||
    note.length > 160 ||
    !((kind === "coins" && [1, 5, 10, 25].includes(amount)) || (kind === "feature" && amount === 0))
  )
    return "Check the member, award and reason.";
  const { error } = await db.rpc("blue_date_award", {
    owner_id: actor,
    target,
    action_name: kind,
    quantity: amount,
    note: note.trim(),
    request_id: requestId,
  });
  if (error?.message.includes("DAILY_LIMIT")) return "The rolling 24-hour promotional limit has been reached.";
  if (error?.message.includes("RECENT_AWARD") || error?.message.includes("DUPLICATE_AWARD"))
    return "A promotion was already applied. Check the history below.";
  if (error?.message.includes("FEATURE_UNAVAILABLE"))
    return "This member isn’t currently eligible for featured placement.";
  if (error) return "This promotion couldn’t be applied. Check member eligibility.";
  revalidatePath("/admin/business");
  revalidatePath("/admin");
  revalidatePath("/account");
  revalidatePath("/discover");
  return null;
}

// Read-only reconciliation. Only receipts already linked to the dating ledger
// are eligible. Never enumerate payments from unrelated applications.
export async function checkRevenue() {
  const { db } = await owner();
  const { data, error, count } = await db
    .from("coin_ledger")
    .select("ref,reason,user_id,profiles(stripe_customer_id)", { count: "exact" })
    .gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString())
    .in("reason", [
      "plan_deluxe_monthly",
      "plan_vip_monthly",
      ...Object.keys(COIN_PACKS).map((k) => "purchase_" + k),
    ])
    .or("ref.like.cs*,ref.like.in*")
    .not("ref", "like", "*:*")
    .order("created_at", { ascending: false })
    .limit(25);
  if (error || !process.env.STRIPE_SECRET_KEY) return null;
  const stripe = getStripe();
  const prices = Object.values(PLANS)
    .map((plan) => process.env[plan.envPrice])
    .filter(Boolean);
  const refunds = data.length
    ? await db
        .from("refund_totals")
        .select("receipt,refunded")
        .in(
          "receipt",
          data.map((row) => row.ref),
        )
    : { data: [], error: null };
  const byReceipt = new Map((refunds.data ?? []).map((r) => [r.receipt, Number(r.refunded)]));
  const dashboard =
    "https://dashboard.stripe.com/" + (process.env.STRIPE_SECRET_KEY.includes("_test_") ? "test/" : "");
  const links: { url: string; type: string; gross: number; refunded: number | null }[] = [];
  const result = {
    total: count ?? 0,
    checked: 0,
    subscriptions: 0,
    coins: 0,
    refunded: refunds.error ? null : 0,
    links,
  };
  for (const row of data) {
    const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
    const customer = profile?.stripe_customer_id;
    if (!customer || !/^cus_[a-zA-Z0-9]+$/.test(customer)) continue;
    const refunded = refunds.error ? null : (byReceipt.get(row.ref) ?? 0);
    try {
      if (/^cs_(test|live)_[a-zA-Z0-9]+$/.test(row.ref)) {
        const session = await stripe.checkout.sessions.retrieve(row.ref);
        if (
          session.customer !== customer ||
          session.mode !== "payment" ||
          session.metadata?.user_id !== row.user_id ||
          row.reason !== "purchase_" + session.metadata?.item ||
          session.currency !== "usd" ||
          session.payment_status !== "paid"
        )
          continue;
        const gross = session.amount_total ?? 0;
        const pi =
          typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
        const hasPayment = pi && /^pi_[a-zA-Z0-9]+$/.test(pi);
        links.push({
          type: hasPayment ? "Coin payment" : "Coin buyer",
          url: dashboard + (hasPayment ? "payments/" + pi : "customers/" + customer),
          gross,
          refunded,
        });
        result.coins += gross;
      } else if (/^in_[a-zA-Z0-9]+$/.test(row.ref)) {
        const invoice = await stripe.invoices.retrieve(row.ref);
        const price = invoice.lines.data[0]?.pricing?.price_details?.price;
        if (
          invoice.customer !== customer ||
          invoice.currency !== "usd" ||
          invoice.status !== "paid" ||
          !prices.includes(typeof price === "string" ? price : price?.id)
        )
          continue;
        links.push({
          type: "Subscription invoice",
          url: dashboard + "invoices/" + row.ref,
          gross: invoice.amount_paid,
          refunded,
        });
        result.subscriptions += invoice.amount_paid;
      } else continue;
      if (result.refunded !== null && refunded !== null) result.refunded += refunded;
      result.checked++;
    } catch {
      // Exclude missing or inaccessible receipts and report the actual coverage.
    }
  }
  return result;
}
