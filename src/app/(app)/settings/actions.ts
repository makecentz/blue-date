"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/session";
import { canReceiveDigest } from "../notifications/config";
import type { Preferences } from "../notifications/model";

export async function savePreferences(p: Preferences) {
  const { supabase, user } = await requireMember();
  if (p.digest !== "off" && (!user.email_confirmed_at || !canReceiveDigest(user.email)))
    return "Email summaries are unavailable. Select Off to save your other preferences.";
  const { error } = await supabase.rpc("blue_date_save_alerts", {
    chosen: p.channels,
    silence: p.quiet,
    starts: p.quiet_from,
    ends: p.quiet_until,
    zone_name: p.time_zone,
    frequency: p.digest,
  });
  if (error) return "Check your quiet hours and notification settings, then try again.";
  revalidatePath("/settings");
  revalidatePath("/notifications");
  return null;
}

export async function unblock(id: string) {
  const { supabase, profile } = await requireMember();
  const { error } = await supabase.from("blocks").delete().eq("blocked", id).eq("blocker", profile.id);
  if (error) return "Couldn’t unblock this member.";
  revalidatePath("/settings");
  revalidatePath("/discover");
  return null;
}

export async function setFeaturePermission(enabled: boolean) {
  const { supabase } = await requireMember();
  const { error } = await supabase.rpc("blue_date_feature_permission", { enabled: enabled === true });
  if (error) return "Couldn’t update featured placement.";
  revalidatePath("/settings");
  revalidatePath("/account");
  return null;
}
