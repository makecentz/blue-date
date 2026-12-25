import type { createServiceClient } from "@/lib/supabase/server";
import { PLANS } from "@/lib/plans";

type Database = ReturnType<typeof createServiceClient>;
type Registration = { created_at: string; status: string; tier: string };
const day = 86_400_000;
const money = (price: string) => Math.round(Number(price.replace("$", "")) * 100);

export function estimateMonthly(deluxe: number, vip: number) {
  // Tier membership does not identify the subscriber’s billing interval.
  const monthly = vip * money(PLANS.vip_monthly.price);
  const sixMonth = Math.round((deluxe * money(PLANS.deluxe_6mo.price)) / 6);
  const singleMonth = deluxe * money(PLANS.deluxe_monthly.price);
  return [monthly + Math.min(sixMonth, singleMonth), monthly + Math.max(sixMonth, singleMonth)];
}

export function signupSeries(now: number) {
  const today = Math.floor(now / day) * day;
  const start = today - 29 * day;
  const days = Array.from({ length: 30 }, (_, n) => ({
    date: new Date(start + n * day).toISOString().slice(0, 10),
    count: 0,
  }));
  let total = 0,
    approved = 0,
    paid = 0;
  return {
    from: new Date(start).toISOString(),
    add(rows: Registration[]) {
      for (const row of rows) {
        const index = Math.floor((Date.parse(row.created_at) - start) / day);
        if (!days[index]) continue;
        days[index].count++;
        total++;
        if (row.status === "approved") {
          approved++;
          if (row.tier === "deluxe" || row.tier === "vip") paid++;
        }
      }
    },
    totals: () => ({ days, total, approved, paid }),
  };
}

async function registrations(db: Database, now: number) {
  const series = signupSeries(now);
  let offset = 0;
  for (;;) {
    const { data, error, count } = await db
      .from("profiles")
      .select("created_at,status,tier", { count: "exact" })
      .eq("is_admin", false)
      .gte("created_at", series.from)
      .lte("created_at", new Date(now).toISOString())
      .order("created_at")
      .order("id")
      .range(offset, offset + 999);
    if (error || count === null || (!data.length && count > offset)) return null;
    series.add(data);
    offset += data.length;
    if (offset >= count) return series.totals();
  }
}

export async function loadAnalytics(db: Database, now: number) {
  const cutoff = new Date(now - 7 * day).toISOString();
  const optedIn = () =>
    db
      .from("blue_date_presence")
      .select("member_id,profiles!inner(id)", { count: "exact", head: true })
      .eq("show_activity", true)
      .eq("profiles.status", "approved")
      .eq("profiles.is_admin", false);
  const [signups, active, returning, eligible, refunded] = await Promise.all([
    registrations(db, now),
    optedIn().gte("last_seen", cutoff),
    optedIn().gte("last_seen", cutoff).lt("profiles.created_at", cutoff),
    optedIn(),
    db.from("refund_totals").select("receipt", { head: true, count: "exact" }).gt("refunded", 0),
  ]);
  return {
    signups,
    active: active.count,
    returning: returning.count,
    eligible: eligible.count,
    refunded: refunded.count,
  };
}
