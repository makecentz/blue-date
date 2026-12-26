import { createHash, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

type Env = Record<string, string | undefined>;
type Reviewer = { id: string; email: string; password: string };

/**
 * The one account that app store reviewers can open without an emailed code.
 * Null, which turns the feature off, unless all three settings are present and valid.
 */
export function reviewerAccount(env: Env = process.env): Reviewer | null {
  const id = env.BLUE_DATE_REVIEWER_ID?.trim().toLowerCase() ?? "";
  const email = env.BLUE_DATE_REVIEWER_EMAIL?.trim().toLowerCase() ?? "";
  const password = env.BLUE_DATE_REVIEWER_PASSWORD ?? "";
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) || !/^[^@\s]+@[^@\s]+$/.test(email)) return null;
  // The length is the protection against guessing, so a short password keeps this off.
  if (!/^[\x21-\x7e]{24,200}$/.test(password)) return null;
  // The staff owner signs in without an authenticator, so never expose that account here.
  if (id === env.BLUE_DATE_OWNER_ID?.trim().toLowerCase()) return null;
  return { id, email, password };
}

export function isReviewerEmail(input: unknown, env: Env = process.env) {
  const account = reviewerAccount(env);
  return Boolean(account && typeof input === "string" && input.trim().toLowerCase() === account.email);
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Checks the reviewer's details, then returns a single-use token for that account only.
 *
 * @param db Creates a service-role client. Called only after the password matches.
 */
export async function reviewerToken(
  email: unknown,
  password: unknown,
  db: () => SupabaseClient,
  env: Env = process.env,
): Promise<string | null> {
  const account = reviewerAccount(env);
  if (!account || !isReviewerEmail(email, env) || typeof password !== "string") return null;
  if (!timingSafeEqual(digest(password), digest(account.password))) return null;

  const admin = db();
  // Generating a link can create a missing user, so confirm the account exists first.
  const { data: found, error } = await admin.auth.admin.getUserById(account.id);
  if (error || found.user?.email?.toLowerCase() !== account.email) return null;
  const { data: profile } = await admin
    .from("profiles")
    .select("status,is_admin")
    .eq("id", account.id)
    .maybeSingle<{ status: string; is_admin: boolean }>();
  if (profile?.status !== "approved" || profile.is_admin !== false) return null;

  const link = await admin.auth.admin.generateLink({ type: "magiclink", email: account.email });
  if (link.error || link.data.user.id !== account.id) return null;
  return link.data.properties.hashed_token;
}
