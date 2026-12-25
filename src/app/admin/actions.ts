"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { getStaffSession } from "@/lib/session";
import { isStagedPhoto, publishPhotos, validSignupPhotos } from "@/lib/profile-media";

async function admin(role: string, operation: string, form: FormData) {
  const { staff: profile, needsMfa } = await getStaffSession();
  if (!profile) throw new Error("Not allowed");
  if (needsMfa || !["owner", role].includes(profile.staff_role)) throw new Error("Access denied");
  const db = createServiceClient();
  await db
    .from("staff_log")
    .insert({
      actor: profile.id,
      operation,
      target: String(form.get("id") ?? form.get("creator_id") ?? form.get("code")),
      note: String(form.get("decision") ?? form.get("action") ?? form.get("note") ?? "").slice(0, 500),
    })
    .throwOnError();
  return { db, me: profile };
}

export async function reviewProfile(formData: FormData) {
  const { db } = await admin("moderator", "reviewProfile", formData);
  const id = String(formData.get("id"));
  const decision = String(formData.get("decision"));
  if (!["approved", "rejected", "banned"].includes(decision)) return;
  const review = async (photos?: string[], previous?: string) => {
    const query = db
      .from("profiles")
      .update({ status: decision, ...(photos ? { photos } : {}) })
      .eq("id", id)
      .eq("is_admin", false);
    if (previous) query.eq("status", previous);
    if (decision === "approved") query.eq("id_verified", true);
    await query.select("id").single().throwOnError();
  };
  if (decision === "approved") {
    const { data: application } = await db
      .from("profiles")
      .select("id,photos,status")
      .eq("id", id)
      .eq("is_admin", false)
      .eq("id_verified", true)
      .single()
      .throwOnError();
    const photos = application.photos as string[];
    const staged = photos.filter((p) => isStagedPhoto(application.id, p, "signup"));
    if (staged.length) {
      if (!(await validSignupPhotos(application.id, staged))) throw new Error("Application photos unavailable.");
      await publishPhotos(application.id, photos, "signup", (urls) => review(urls, application.status));
    } else {
      // Already-public legacy photos must still work for approvals and reinstatements.
      await review(undefined, application.status);
    }
  } else {
    await review();
  }
  revalidatePath("/admin");
}

export async function reviewTrade(formData: FormData) {
  const { db, me } = await admin("moderator", "reviewTrade", formData);
  const id = String(formData.get("id"));

  const approve = formData.get("decision") === "approved";
  const { data: proof } = await db
    .from("trade_verifications")
    .update({ status: approve ? "approved" : "rejected", reviewed_by: me.id })
    .eq("id", id)
    .select("user_id")
    .single()
    .throwOnError();
  if (approve) await db.from("profiles").update({ trade_verified: true }).eq("id", proof.user_id).throwOnError();
  revalidatePath("/admin");
}

/** Staff can grant or remove the Trade Verified badge after their own check, with or without an uploaded document. */
export async function setTradeVerified(formData: FormData) {
  const { db } = await admin("moderator", "setTradeVerified", formData);
  const decision = String(formData.get("note"));
  if (!["verify", "remove"].includes(decision)) throw new Error("Invalid decision");
  await db
    .from("profiles")
    .update({ trade_verified: decision === "verify" })
    .eq("id", String(formData.get("id")))
    .eq("works_trade", true)
    .select("id")
    .single()
    .throwOnError();
  revalidatePath("/admin");
}

export async function resolveReport(formData: FormData) {
  const { db, me } = await admin("moderator", "resolveReport", formData);
  const id = String(formData.get("id"));
  const action = String(formData.get("action"));
  const { data: report } = await db
    .from("reports")
    .select("reported")
    .eq("id", id)
    .eq("status", "open")
    .single()
    .throwOnError();
  if (action === "claim") {
    await db
      .from("reports")
      .update({ reviewer: me.id })
      .eq("id", id)
      .is("reviewer", null)
      .select("id")
      .single()
      .throwOnError();
    revalidatePath("/admin");
    return;
  }
  if (!["ban", "dismiss"].includes(action)) throw new Error("Invalid decision");
  const reported = report.reported;
  if (action === "ban")
    await db
      .from("profiles")
      .update({ status: "banned" })
      .eq("id", reported)
      .eq("is_admin", false)
      .select("id")
      .single()
      .throwOnError();
  await db
    .from("reports")
    .update({ status: action === "dismiss" ? "dismissed" : "actioned" })
    .eq("id", id)
    .throwOnError();
  revalidatePath("/admin");
}

export async function createCreator(formData: FormData) {
  const { db } = await admin("finance", "createCreator", formData);
  const code = String(formData.get("code")).toLowerCase().trim();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  let userId: string | null = null;
  if (email) {
    const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
    userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
  }
  await db
    .from("creators")
    .insert({
      name: String(formData.get("name")).trim(),
      code,
      commission_rate: Number(formData.get("rate") ?? 20) / 100,
      user_id: userId,
    })
    .throwOnError();
  revalidatePath("/admin");
}

export async function markCommissionsPaid(formData: FormData) {
  const { db } = await admin("finance", "markCommissionsPaid", formData);
  const creatorId = String(formData.get("creator_id"));
  await db
    .from("commissions")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("creator_id", creatorId)
    .in("status", ["pending", "payable"])
    .lte("available_at", new Date().toISOString())
    .throwOnError();
  revalidatePath("/admin");
}

export async function viewProof(form: FormData) {
  const { db } = await admin("moderator", "viewProof", form);
  const { data } = await db
    .from("trade_verifications")
    .select("document_path,user_id")
    .eq("id", String(form.get("id")))
    .single()
    .throwOnError();
  if (!data.document_path.startsWith(data.user_id + "/")) throw new Error("Invalid document");
  const result = await db.storage.from("verifications").createSignedUrl(data.document_path, 90);
  if (result.error) throw result.error;
  redirect(result.data.signedUrl);
}

export async function handleCase(form: FormData) {
  const { db, me } = await admin("support", "handleCase", form);
  const response = String(form.get("response") ?? "")
    .trim()
    .slice(0, 1500);
  await db
    .from("support_cases")
    .update({ assigned: me.id, response: response || null })
    .eq("id", String(form.get("id")))
    .is("response", null)
    .select("id")
    .single()
    .throwOnError();
  revalidatePath("/admin");
}

export async function changeRole(form: FormData) {
  const { db, me } = await admin("owner", "changeRole", form);
  const id = String(form.get("id"));
  const role = String(form.get("decision"));
  if (id === me.id || !["finance", "moderator", "support", "remove"].includes(role))
    throw new Error("Invalid role");
  const update = role === "remove" ? { is_admin: false } : { is_admin: true, staff_role: role };
  await db
    .from("profiles")
    .update(update)
    .eq("id", id)
    .eq("status", "approved")
    .or("is_admin.eq.false,staff_role.neq.owner")
    .select("id")
    .single()
    .throwOnError();
  revalidatePath("/admin");
}
