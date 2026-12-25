import type { createServiceClient } from "@/lib/supabase/server";

type Db = ReturnType<typeof createServiceClient>;

/** Give the referring creator their share, if the member came from a creator link within the window. */
export async function recordCommission(db: Db, userId: string, ref: string, kind: "subscription" | "coins", amountCents: number) {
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
