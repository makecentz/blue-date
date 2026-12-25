import type { SupabaseClient, User } from "@supabase/supabase-js";
import type Stripe from "stripe";

type Member = { id: string; status: string; is_admin: boolean; stripe_customer_id: string | null };
type Result = "deleted" | "sign-in-kept" | "review" | "staff";

const REVIEW_NOTE = "I request permanent removal of my Blue Date profile and associated personal data.";

/** Supabase deletes files, not folders, and lists them a page at a time. */
async function emptyFolder(db: SupabaseClient, bucket: string, folder: string) {
  const store = db.storage.from(bucket);
  for (;;) {
    const { data, error } = await store.list(folder, { limit: 1000 });
    if (error) throw error;
    if (!data.length) return;
    const removed = await store.remove(data.map((file) => folder + "/" + file.name));
    if (removed.error) throw removed.error;
    if (!removed.data.length) throw new Error("Files in " + bucket + " could not be removed");
  }
}

/** Ends billing, then removes card details and the ID photos Stripe holds. Safe to repeat. */
async function eraseStripe(stripe: Stripe, member: string, customer: string | null) {
  for await (const check of stripe.identity.verificationSessions.list({ client_reference_id: member, limit: 100 })) {
    if (!check.redaction) await stripe.identity.verificationSessions.redact(check.id);
  }
  if (!customer) return;
  const current = await stripe.customers.retrieve(customer);
  // Deleting a customer also cancels their subscriptions immediately.
  if (!current.deleted) await stripe.customers.del(customer);
}

/**
 * Permanently deletes a member. Outside services go first and every step can be repeated,
 * so a member can try again if one fails.
 *
 * @param db Service-role client.
 * @param stripe Called only when there may be something to erase.
 */
export async function deleteAccount(db: SupabaseClient, stripe: () => Stripe, user: User): Promise<Result> {
  const { data: member } = await db
    .from("profiles")
    .select("id,status,is_admin,stripe_customer_id")
    .eq("id", user.id)
    .maybeSingle<Member>()
    .throwOnError();

  if (member) {
    if (member.is_admin) return "staff";
    // Deleting would erase the evidence and let a banned member sign straight back up.
    const { count } = await db
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("reported", member.id)
      .eq("status", "open")
      .throwOnError();
    if (member.status === "banned" || count !== 0) {
      await requestReview(db, member.id);
      return "review";
    }

    if (member.stripe_customer_id || process.env.STRIPE_SECRET_KEY)
      await eraseStripe(stripe(), member.id, member.stripe_customer_id);
    const { data: matches } = await db
      .from("matches")
      .select("id")
      .or(`user_a.eq.${member.id},user_b.eq.${member.id}`)
      .throwOnError();
    for (const match of matches ?? []) await emptyFolder(db, "blue-date-chat", match.id);
  }
  // An unfinished application can have uploads before it has a profile.
  for (const bucket of ["photos", "verifications", "blue-date-profiles"]) await emptyFolder(db, bucket, user.id);

  if (member) {
    // Everything else about the member is removed by the database's cascading deletes.
    await db.from("profiles").delete().eq("id", member.id).throwOnError();
  }
  // The sign-in can belong to another app in the same Supabase project. Only the server can set this mark.
  if (user.app_metadata?.signup_source === "blue-date") {
    const { error } = await db.auth.admin.deleteUser(user.id);
    if (error) throw error;
    return "deleted";
  }
  await db
    .from("support_cases")
    .insert({ topic: "Deletion", details: "Member data was deleted. Check whether to remove sign-in " + user.id + "." })
    .throwOnError();
  return "sign-in-kept";
}

async function requestReview(db: SupabaseClient, member: string) {
  const { data } = await db
    .from("support_cases")
    .select("id")
    .eq("member", member)
    .eq("topic", "Deletion")
    .is("response", null)
    .limit(1)
    .throwOnError();
  if (!data?.length) {
    await db.from("support_cases").insert({ member, topic: "Deletion", details: REVIEW_NOTE }).throwOnError();
  }
}
