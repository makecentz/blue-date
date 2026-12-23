import { requireMember } from "@/lib/session";
import { nowMs } from "@/lib/plans";
import { Planner, type Match, type Plan } from "./Planner";

export const metadata = { title: "Date plans" };

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ match?: string }> }) {
  const { supabase, profile } = await requireMember();
  const now = nowMs();
  const [matches, plans, feature, params] = await Promise.all([
    supabase.rpc("blue_date_plan_matches"),
    supabase
      .from("blue_date_plans")
      .select("id,match_id,activity,venue,status,starts_at,inviter")
      .gte("starts_at", new Date(now - 30 * 86400_000).toISOString())
      .in("status", ["pending", "accepted"])
      .order("starts_at"),
    supabase.from("blue_date_community_settings").select("enabled").eq("key", "date_invites").single(),
    searchParams,
  ]);
  if (matches.error || plans.error || feature.error)
    return (
      <div role="alert" className="rounded-3xl border border-line bg-white p-8">
        <h1 className="text-2xl font-extrabold">Date plans</h1>
        <p className="mt-2">Your plans couldn’t load. Try refreshing or reach out through Support.</p>
      </div>
    );
  return (
    <Planner
      matches={matches.data as Match[]}
      plans={plans.data as Plan[]}
      me={profile.id}
      photo={profile.photos?.[0] ?? null}
      now={now}
      initialMatch={typeof params.match === "string" ? params.match : ""}
      invitesOpen={feature.data.enabled}
    />
  );
}
