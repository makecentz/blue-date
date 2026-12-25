"use server";

import { redirect } from "next/navigation";
import { deleteAccount } from "@/lib/delete-account";
import { getSession, isStaffOwner } from "@/lib/session";
import { getStripe } from "@/lib/stripe";
import { createServiceClient } from "@/lib/supabase/server";

export async function confirmDeletion(_: string, form: FormData): Promise<string> {
  const { supabase, user } = await getSession();
  if (!user) redirect("/login?next=/delete-account");
  if (String(form.get("confirm")).trim().toUpperCase() !== "DELETE") return "Type DELETE to continue.";
  const staff = "Staff accounts can’t be deleted here. Ask the Blue Date owner to remove your staff access first.";
  if (isStaffOwner(user)) return staff;
  let result;
  try {
    result = await deleteAccount(createServiceClient(), getStripe, user);
  } catch (error) {
    console.error("account deletion failed", error);
    return "We couldn’t finish deleting your account. Try again, or contact Support if this keeps happening.";
  }
  if (result === "staff") return staff;
  if (result === "review") redirect("/delete-account?review=1");
  await supabase.auth.signOut({ scope: "local" });
  redirect("/delete-account/done" + (result === "sign-in-kept" ? "?email=1" : ""));
}
