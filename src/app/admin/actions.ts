"use server";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";

async function admin() {
  const { profile } = await getSession();
  if (!profile?.is_admin) throw new Error("Not allowed");
  return { db: createServiceClient(), me: profile };
}

export async function reviewProfile(formData: FormData) {
  const { db } = await admin();
  const id = String(formData.get("id"));
  const decision = String(formData.get("decision"));
  if (!["approved", "rejected", "banned"].includes(decision)) return;
  const update: Record<string, unknown> = { status: decision };
  if (decision === "approved") update.id_verified = formData.get("id_verified") === "on";
  await db.from("profiles").update(update).eq("id", id);
  revalidatePath("/admin");
}

export async function reviewTrade(formData: FormData) {
  const { db, me } = await admin();
  const id = String(formData.get("id"));
  const userId = String(formData.get("user_id"));
  const approve = formData.get("decision") === "approved";
  await db.from("trade_verifications").update({ status: approve ? "approved" : "rejected", reviewed_by: me.id }).eq("id", id);
  if (approve) await db.from("profiles").update({ trade_verified: true }).eq("id", userId);
  revalidatePath("/admin");
}

export async function resolveReport(formData: FormData) {
  const { db } = await admin();
  const id = String(formData.get("id"));
  const action = String(formData.get("action"));
  const reported = String(formData.get("reported"));
  if (action === "ban") await db.from("profiles").update({ status: "banned" }).eq("id", reported);
  await db.from("reports").update({ status: action === "dismiss" ? "dismissed" : "actioned" }).eq("id", id);
  revalidatePath("/admin");
}

export async function createCreator(formData: FormData) {
  const { db } = await admin();
  const code = String(formData.get("code")).toLowerCase().trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  let userId: string | null = null;
  if (email) {
    const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
    userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
  }
  await db.from("creators").insert({
    name: String(formData.get("name")).trim(),
    code,
    commission_rate: Number(formData.get("rate") ?? 20) / 100,
    user_id: userId,
  });
  revalidatePath("/admin");
}

export async function markCommissionsPaid(formData: FormData) {
  const { db } = await admin();
  const creatorId = String(formData.get("creator_id"));
  await db
    .from("commissions")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("creator_id", creatorId)
    .in("status", ["pending", "payable"])
    .lte("available_at", new Date().toISOString());
  revalidatePath("/admin");
}
