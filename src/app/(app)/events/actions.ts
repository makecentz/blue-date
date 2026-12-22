"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/session";

export async function rsvp(eid: string, going: boolean) {
  const { supabase } = await requireMember();
  const { error } = await supabase.rpc("blue_date_rsvp", { eid, going });
  if (error?.message.includes("EVENT_FULL")) return "The last spot was just taken. Check back for cancellations.";
  if (error) return "This booking couldn’t be updated. Refresh to check availability.";
  revalidatePath("/events");
  return null;
}
