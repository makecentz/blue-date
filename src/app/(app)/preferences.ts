"use server";

import { requireMember } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function bookmark(id: string, on: boolean) {
  const { profile, supabase } = await requireMember();
  const table = supabase.from("blue_date_favorites");
  const { error } = await (on
    ? table.insert({ member_id: profile.id, target_id: id })
    : table.delete().eq("member_id", profile.id).eq("target_id", id));
  revalidatePath("/favorites");
  return !error || (on && error.code === "23505");
}

export async function saveFilters(name: string, filters: Record<string, string> | null) {
  const { profile, supabase } = await requireMember();
  name = name.trim();
  if (!name || name.length > 48) return false;
  const table = supabase.from("blue_date_searches");
  if (filters) {
    const { count, error } = await table.select("*", { count: "exact", head: true }).eq("member_id", profile.id);
    if (error || (count ?? 0) >= 12) return false;
  }
  const { error } = await (filters
    ? table.insert({ member_id: profile.id, name, filters })
    : table.delete().eq("member_id", profile.id).eq("name", name));
  if (!error) revalidatePath("/discover");
  return !error;
}

async function presence(change: { show_activity?: boolean; available_until?: string | null }) {
  const { profile } = await requireMember();
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  const { error } = await createServiceClient()
    .from("blue_date_presence")
    .upsert({ member_id: profile.id, last_seen: new Date().toISOString(), ...change });
  return !error;
}

export async function toggleActivity(value: boolean) {
  const ok = await presence({ show_activity: value === true });
  if (ok) revalidatePath("/", "layout");
  return ok;
}

export async function checkIn() {
  const { profile } = await requireMember();
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  await createServiceClient()
    .from("blue_date_presence")
    .update({ last_seen: new Date().toISOString() })
    .eq("member_id", profile.id)
    .eq("show_activity", true);
}

export async function offClock(enabled: boolean) {
  const ok = await presence({
    available_until: enabled ? new Date(Date.now() + 4 * 3600000).toISOString() : null,
  });
  if (ok) revalidatePath("/discover");
  return ok;
}
