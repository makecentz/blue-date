import { activeMatches } from "@/lib/active-matches";
import { nowMs } from "@/lib/plans";
import { requireMember } from "@/lib/session";
import type { Match } from "../plans/Planner";
import { Dashboard, type PickedProfile, type Upcoming } from "./Dashboard";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const { supabase: db, profile } = await requireMember();
  const [candidates, matches, inbox, plans, invites] = await Promise.all([
    db.rpc("blue_date_discover", { saved: false }).select("id,display_name,photos,age,city,state,id_verified").limit(2),
    db.rpc("blue_date_plan_matches"),
    activeMatches(db),
    db.from("blue_date_plans")
      .select("match_id,activity,starts_at,status")
      .gt("starts_at", new Date(nowMs()).toISOString())
      .in("status", ["accepted", "pending"])
      .order("starts_at"),
    db.from("blue_date_community_settings").select("enabled").eq("key", "date_invites").single(),
  ]);

  // Only surface active conversations. Plan matches return shared slots, never a partner's private availability.
  const visible = new Set(inbox.data.map((thread) => thread.match_id));
  const recent = ((matches.data ?? []) as Match[]).filter((match) => visible.has(match.mid));
  const byId = new Set(recent.map((match) => match.mid));
  const upcoming = ((plans.data ?? []) as Upcoming[]).filter((plan) => byId.has(plan.match_id));

  return (
    <>
      <Dashboard
        profile={profile}
        matches={recent}
        matchesUnavailable={!!(matches.error || inbox.error)}
        upcoming={upcoming}
        people={(candidates.data ?? []) as PickedProfile[]}
        invites={!!invites.data?.enabled && !plans.error}
      />
      {[matches, inbox, plans, candidates, invites].some((result) => result.error) && (
        <p className="mt-5 text-sm text-steel" role="status">
          Some updates couldn’t load. Refresh to try again.
        </p>
      )}
    </>
  );
}
