import { redirect } from "next/navigation";
import { reviewerAccount } from "@/lib/reviewer";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  display_name: string;
  birthdate: string;
  gender: "man" | "woman" | "nonbinary";
  interested_in: string[];
  city: string;
  state: string;
  bio: string | null;
  photos: string[];
  works_trade: boolean;
  trade: string | null;
  years_in_trade: number | null;
  union_member: boolean | null;
  schedule: string | null;
  relationship_goal: string | null;
  wants_kids: string | null;
  prompts: Record<string, string>;
  status: "pending" | "approved" | "rejected" | "banned";
  id_verified: boolean;
  trade_verified: boolean;
  tier: "free" | "deluxe" | "vip";
  coins: number;
  last_free_reveal: string | null;
  availability: string[];
  incognito_until: string | null;
  boost_until: string | null;
  stripe_customer_id: string | null;
  is_admin: boolean;
  staff_role: string;
};

export type PublicProfile = {
  id: string;
  display_name: string;
  age: number;
  gender: string;
  city: string;
  state: string;
  bio: string | null;
  photos: string[];
  works_trade: boolean;
  trade: string | null;
  years_in_trade: number | null;
  union_member: boolean | null;
  schedule: string | null;
  relationship_goal: string | null;
  wants_kids: string | null;
  prompts: Record<string, string>;
  id_verified: boolean;
  trade_verified: boolean;
  is_vip: boolean;
  boosted: boolean;
};

/** Signed-in user and their profile (or null). */
export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>();
  return { supabase, user, profile };
}

// Bind staff access to the verified Auth identity, independent of dating membership.
export function isStaffOwner(user: { id: string; email_confirmed_at?: string } | null) {
  return Boolean(user?.email_confirmed_at && user.id === process.env.BLUE_DATE_OWNER_ID);
}

export async function getStaffSession() {
  const { user, profile, supabase } = await getSession();
  // Only the configured, email-confirmed owner can use single-factor admin access.
  if (user && isStaffOwner(user)) {
    return { staff: { id: user.id, staff_role: "owner" }, needsMfa: false };
  }
  // The app store review account never gets staff pages, even if its profile is changed later.
  if (!profile?.is_admin || profile.id === reviewerAccount()?.id || profile.status !== "approved") {
    return { staff: null, needsMfa: false };
  }
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return { staff: profile, needsMfa: data?.currentLevel !== "aal2" };
}

/** For member pages: must be signed in, onboarded and approved. */
export async function requireMember() {
  const s = await getSession();
  if (!s.user) redirect("/login");
  if (isStaffOwner(s.user)) redirect("/admin");
  if (!s.profile) redirect("/onboarding");
  if (s.profile.status !== "approved") redirect("/pending");
  return { ...s, user: s.user, profile: s.profile };
}

export const isPaid = (p: Pick<Profile, "tier">) => p.tier === "deluxe" || p.tier === "vip";
