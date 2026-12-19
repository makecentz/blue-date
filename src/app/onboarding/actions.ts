"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { GOALS, KIDS, SCHEDULES, US_STATES } from "@/lib/plans";

export type OnboardingInput = {
  display_name: string;
  birthdate: string;
  gender: "man" | "woman" | "nonbinary";
  interested_in: string[];
  city: string;
  state: string;
  bio: string;
  photos: string[];
  works_trade: boolean;
  trade: string | null;
  years_in_trade: number | null;
  union_member: boolean | null;
  schedule: string | null;
  relationship_goal: string | null;
  wants_kids: string | null;
  prompts: Record<string, string>;
  proof_path: string | null;
  proof_type: string | null;
};

export async function createProfile(input: OnboardingInput): Promise<{ error: string } | void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Validate
  const name = input.display_name.trim();
  if (name.length < 2 || name.length > 40) return { error: "Enter your first name." };
  const birth = new Date(input.birthdate);
  const adult = new Date();
  adult.setFullYear(adult.getFullYear() - 18);
  if (Number.isNaN(birth.getTime()) || birth > adult) return { error: "You must be 18 or older to join." };
  if (!["man", "woman", "nonbinary"].includes(input.gender)) return { error: "Choose how you identify." };
  const interested = input.interested_in.filter((g) => ["man", "woman", "nonbinary"].includes(g));
  if (!interested.length) return { error: "Choose who you'd like to meet." };
  if (!input.city.trim() || !US_STATES.includes(input.state)) return { error: "Enter your city and state." };
  if (!input.photos.length) return { error: "Add at least one clear photo of yourself." };
  const photos = input.photos.filter((p) => p.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${user.id}/`)).slice(0, 6);
  if (!photos.length) return { error: "Add at least one clear photo of yourself." };
  const worksTrade = input.gender === "man" ? true : input.works_trade;
  if (worksTrade && !input.trade) return { error: "Tell us your trade." };
  if (input.gender === "man" && !input.proof_path) return { error: "Upload proof of your trade, like a license, union card or work badge." };
  if (input.proof_path && !input.proof_path.startsWith(`${user.id}/`)) return { error: "Upload your proof again." };

  const prompts: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.prompts ?? {})) if (v?.trim()) prompts[k.slice(0, 60)] = v.trim().slice(0, 300);

  const { error } = await supabase.from("profiles").insert({
    id: user.id,
    display_name: name,
    birthdate: input.birthdate,
    gender: input.gender,
    interested_in: interested,
    city: input.city.trim().slice(0, 60),
    state: input.state,
    bio: input.bio.trim().slice(0, 600) || null,
    photos,
    works_trade: worksTrade,
    trade: worksTrade ? input.trade : null,
    years_in_trade: worksTrade ? input.years_in_trade : null,
    union_member: worksTrade ? input.union_member : null,
    schedule: input.schedule && input.schedule in SCHEDULES ? input.schedule : null,
    relationship_goal: input.relationship_goal && input.relationship_goal in GOALS ? input.relationship_goal : null,
    wants_kids: input.wants_kids && input.wants_kids in KIDS ? input.wants_kids : null,
    prompts,
  });
  if (error) return { error: error.code === "23505" ? "You already have a profile." : "We couldn't save your profile. Please try again." };

  if (input.proof_path) {
    await supabase.from("trade_verifications").insert({
      user_id: user.id,
      document_path: input.proof_path,
      doc_type: input.proof_type ?? "other",
    });
  }

  // Credit the creator who referred this member, if any
  const ref = (await cookies()).get("bd_ref")?.value;
  if (ref && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const admin = createServiceClient();
    const { data: creator } = await admin.from("creators").select("id").eq("code", ref).eq("active", true).maybeSingle();
    if (creator) {
      await admin.from("profiles").update({ referred_by: creator.id, referred_at: new Date().toISOString() }).eq("id", user.id);
    }
  }

  redirect("/pending");
}
