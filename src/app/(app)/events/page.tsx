import { requireMember } from "@/lib/session";
import { nowMs } from "@/lib/plans";
import { Events, type EventCard } from "./Events";

export const metadata = { title: "Local events" };

export default async function EventsPage() {
  const { supabase, profile } = await requireMember();
  const now = nowMs();
  const [events, totals, feature] = await Promise.all([
    supabase
      .from("blue_date_events")
      .select("*")
      .gt("starts_at", new Date(now).toISOString())
      .order("starts_at"),
    supabase.rpc("blue_date_event_totals"),
    supabase.from("blue_date_community_settings").select("enabled").eq("key", "rsvps").single(),
  ]);
  if (events.error || totals.error || feature.error)
    return (
      <div role="alert" className="rounded-3xl border border-line bg-white p-8">
        <h1 className="text-2xl font-extrabold">Local events</h1>
        <p className="mt-2">The events calendar couldn’t load. Try refreshing or reach out through Support.</p>
      </div>
    );
  const bookings = new Map(
    (totals.data as { event_id: string; reserved: number; attending: boolean }[]).map((t) => [t.event_id, t]),
  );
  const rows = events.data
    .map((e) => ({ ...e, ...bookings.get(e.id) }))
    .filter((e) => !e.cancelled || e.attending);
  return (
    <Events
      me={profile.id}
      now={now}
      listings={rows as EventCard[]}
      city={profile.city}
      state={profile.state}
      enabled={feature.data.enabled}
    />
  );
}
