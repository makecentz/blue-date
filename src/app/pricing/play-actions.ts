"use server";
import { revalidatePath } from "next/cache";
import { COIN_PACKS, PLANS } from "@/lib/plans";
import { syncPlayCoins, syncPlaySubscription, validPlayToken, type PlayResult } from "@/lib/play";
import { playContext, playEnabled } from "@/lib/play-server";
import { getSession } from "@/lib/session";

/** Checks purchases with Google and gives the signed-in member what they paid for. */
export async function confirmPlayPurchases(
  purchases: { item: string; token: string }[],
): Promise<(PlayResult | "failed")[]> {
  if (!playEnabled() || !Array.isArray(purchases)) return [];
  const { profile } = await getSession();
  if (profile?.status !== "approved") return [];
  const ctx = playContext();
  const results: (PlayResult | "failed")[] = [];
  for (const purchase of purchases.slice(0, 10)) {
    const { item, token } = purchase ?? {};
    try {
      if (!validPlayToken(token)) results.push("ignored");
      else if (Object.hasOwn(PLANS, item)) results.push(await syncPlaySubscription(ctx, token, profile.id));
      else if (Object.hasOwn(COIN_PACKS, item)) results.push(await syncPlayCoins(ctx, item, token, profile.id));
      else results.push("ignored");
    } catch (error) {
      console.error("Google Play purchase check failed", error instanceof Error ? error.message : "unknown error");
      results.push("failed");
    }
  }
  if (results.includes("done")) revalidatePath("/", "layout");
  return results;
}
