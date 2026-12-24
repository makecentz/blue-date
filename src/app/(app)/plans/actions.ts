"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/session";
import { scamSignal } from "@/lib/scam";

export async function invite(mid: string, idea: string, place: string, starts: string) {
  const { supabase } = await requireMember();
  if (
    [mid, idea, place, starts].some((s) => typeof s !== "string" || s.length > 160) ||
    !Number.isFinite(Date.parse(starts))
  ) {
    return "Check your plan details and try again.";
  }
  if (scamSignal(idea + " " + place) || /https?:|www\./i.test(idea + place))
    return "Use a public venue name without links, payment requests or contact details.";
  const { error } = await supabase.rpc("blue_date_invite", { mid, idea, place, starts });
  if (error?.message.includes("INVALID_TIME")) return "Pick a future time in the next 180 days.";
  if (error?.message.includes("PENDING_INVITE")) return "You already have a pending invitation with this match.";
  if (error?.message.includes("INVITE_LIMIT")) return "You’ve reached today’s invitation limit for this match.";
  if (error?.message.includes("MEMBERSHIP_REQUIRED")) return "You both need Deluxe or VIP to send date invitations.";
  if (error) return "Check your match, venue and time. This invitation couldn’t be sent.";
  revalidatePath("/plans");
  revalidatePath("/matches");
  revalidatePath("/matches/" + mid);
  return null;
}

export async function respond(planId: string, decision: string) {
  const { supabase } = await requireMember();
  const { error } = await supabase.rpc("blue_date_respond", { plan_id: planId, decision });
  if (error) return "This invitation is no longer available. Refresh your plans.";
  revalidatePath("/plans");
  revalidatePath("/matches", "layout");
  return null;
}
