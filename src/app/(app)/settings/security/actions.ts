"use server";
import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/session";

export async function mediaPreferences(_: string, form: FormData) {
  const { profile, supabase } = await requireMember();
  const action = form.get("action");
  if (action === "calls") {
    const { error } = await supabase
      .from("blue_date_call_preferences")
      .upsert({ member: profile.id, receive_calls: form.get("calls") === "yes" });
    if (error) return "Couldn’t save your preferences. Try again.";
    revalidatePath("/settings/security");
    return "Call preference saved.";
  }
  if (action === "reset" && form.get("confirm") === "yes") {
    const { error } = await supabase.rpc("blue_date_reset_media");
    if (error) return "Couldn’t reset your media permissions. Try again.";
    revalidatePath("/", "layout");
    return "Incoming attachments turned off and private album access revoked.";
  }
  return "Check the confirmation box to continue.";
}
