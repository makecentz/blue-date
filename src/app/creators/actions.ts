"use server";
import { createServiceClient } from "@/lib/supabase/server";

export async function applyAsCreator(_: unknown, formData: FormData): Promise<{ ok: boolean; message: string }> {
  const get = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max);
  const row = {
    name: get("name", 80),
    email: get("email", 200),
    handle: get("handle", 200),
    platform: get("platform", 40),
    followers: get("followers", 40) || null,
    message: get("message", 1000) || null,
  };
  if (row.name.length < 2 || !row.email.includes("@") || !row.handle) return { ok: false, message: "Fill in your name, email and handle." };
  const { error } = await createServiceClient().from("creator_applications").insert(row);
  if (error) return { ok: false, message: "We couldn't send that. Please try again." };
  return { ok: true, message: "Thanks! We'll reach out within a few days." };
}
