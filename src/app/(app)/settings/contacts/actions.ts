"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";

type Result = { done: boolean; message: string };

export async function changeExclusions(_previous: Result, form: FormData): Promise<Result> {
  const { profile, user } = await requireMember();
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { done: false, message: "Contact hiding is unavailable here." };
  const admin = createServiceClient();
  const operation = form.get("operation");
  const failure = { done: false, message: "Couldn’t update your private list. Please try again." };
  if (operation === "add") {
    const email = String(form.get("email") ?? "")
      .trim()
      .toLowerCase();
    const name = String(form.get("label") ?? "").trim();
    if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email === user.email?.toLowerCase())
      return { done: false, message: "Enter a valid email address other than your own." };
    if (!name || name.length > 45 || name.includes("@"))
      return { done: false, message: "Add a private label of up to 45 characters without an email address." };
    const { error } = await admin.rpc("blue_date_hide_contact", {
      owner_id: profile.id,
      address: email,
      nickname: name,
    });
    if (error)
      return error.message === "LIMIT"
        ? { done: false, message: "You can save up to 100 entries. Remove one to make room." }
        : failure;
  } else if (operation === "remove" || operation === "clear") {
    const query = admin.from("blue_date_hidden_contacts").delete().eq("member", profile.id);
    if (operation === "remove") query.eq("id", String(form.get("id")));
    else if (form.get("confirm") !== "clear")
      return { done: false, message: "Confirm that you want to clear the list." };
    const { error } = await query;
    if (error) return failure;
  } else return failure;
  revalidatePath("/", "layout");
  return {
    done: true,
    message:
      operation === "add"
        ? "Contact saved privately."
        : operation === "remove"
          ? "Entry removed."
          : "Your private list is empty.",
  };
}
