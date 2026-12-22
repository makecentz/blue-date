import "server-only";
import { createServiceClient } from "@/lib/supabase/server";

// These server-side settings are the deployment ceiling. The owner can only pause or resume.
export type Feature = "coach" | "photo";
export const featureActions = { coach: "coachAccess", photo: "screeningAccess" };
export const models = {
  "gpt-4.1-nano": { input: 0.1, output: 0.4 },
  "gpt-5.4-mini": { input: 0.75, output: 4.5 },
};

export function coachConfig() {
  const raw = process.env.BLUE_DATE_COACH_DAILY_REQUESTS ?? "";
  const model = process.env.BLUE_DATE_COACH_MODEL?.trim() || "gpt-4.1-nano";
  if (
    !process.env.OPENAI_API_KEY?.trim() ||
    !/^[1-9]\d{0,2}$/.test(raw) ||
    Number(raw) > 180 ||
    !Object.hasOwn(models, model)
  ) return null;
  return { model: model as keyof typeof models, allowance: Number(raw) };
}

export function configured(feature: Feature) {
  return feature === "coach" ? !!coachConfig()
    : !!process.env.OPENAI_API_KEY?.trim() && process.env.BLUE_DATE_PHOTO_SCREENING === "openai";
}

export async function enabled(feature: Feature): Promise<boolean> {
  if (!configured(feature)) return false;
  try {
    const { data, error } = await createServiceClient().from("staff_log").select("target")
      .eq("operation", featureActions[feature]).order("id", { ascending: false }).limit(1).maybeSingle();
    return !error && (!data || data.target === "resume");
  } catch {
    return false;
  }
}

export async function coachUsage() {
  try {
    const { data, error, count } = await createServiceClient()
      .from("blue_date_assistant_usage")
      .select("attempts", { count: "exact" })
      .eq("usage_day", new Date().toISOString().slice(0, 10));
    if (error || !data || data.length !== count) return null;
    return data.reduce((total: number, row) => total + row.attempts, 0);
  } catch {
    return null;
  }
}

// The existing transactional reservation enforces tier limits, 12 s between drafts and
// 180/day globally. Check the lower deployment allowance after committing a reservation
// so simultaneous requests cannot each spend the same remaining slot.
export async function reserveCoach(member: string, allowance: number) {
  const before = await coachUsage();
  if (before === null || before >= allowance) return false;
  const { data, error } = await createServiceClient().rpc("blue_date_assistant_reserve", { uid: member });
  if (error || data !== true) return false;
  const after = await coachUsage();
  return after !== null && after > 0 && after <= allowance;
}
