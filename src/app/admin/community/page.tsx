import Link from "next/link";
import { notFound } from "next/navigation";
import { getStaffSession } from "@/lib/session";
import { nowMs } from "@/lib/plans";
import { createServiceClient } from "@/lib/supabase/server";
import { Mfa } from "../Mfa";
import { CommunityControls, type Settings, type Listing } from "./CommunityControls";

export const metadata = { title: "Community administration" };

type Metrics = {
  members: number;
  approved: number;
  paid: number;
  new_members: number;
  messages: number;
  plans: number;
  rsvps: number;
  matches: number;
  cities?: { city: string; state: string; members: number; recent: number }[];
};

export default async function CommunityAdmin() {
  const { staff, needsMfa } = await getStaffSession();
  if (!staff || !["owner", "moderator"].includes(staff.staff_role)) notFound();
  if (needsMfa) return <Mfa />;
  const owner = staff.staff_role === "owner";
  const db = createServiceClient();
  const [metrics, events, settings, holds] = await Promise.all([
    db.rpc("blue_date_community_metrics"),
    db
      .from("blue_date_events")
      .select("id,title,city,state,starts_at,capacity,cancelled,venue,blue_date_rsvps(count)")
      .gt("starts_at", new Date(nowMs()).toISOString())
      .order("starts_at"),
    db.from("blue_date_community_settings").select("key,enabled").order("key"),
    owner
      ? db.from("blue_date_city_holds").select("city,state").order("state")
      : Promise.resolve({ data: [], error: null }),
  ]);
  const report = metrics.data as Metrics;
  const unavailable = metrics.error || events.error || settings.error || holds.error;
  return (
    <main className="mx-auto min-h-dvh max-w-6xl space-y-6 px-4 py-8 sm:px-7">
      <Link href="/admin" className="text-sm font-bold text-blue hover:underline">
        Back to administration
      </Link>
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Community</h1>
        <p className="mt-1 text-steel">Member activity, city launches and local events</p>
      </header>
      {unavailable ? (
        <p role="alert" className="rounded-2xl border border-line bg-white p-6">
          Community tools could not load. Verify the database migration and refresh.
        </p>
      ) : (
        <>
          <section
            aria-label="Membership"
            className="grid grid-cols-3 gap-3 rounded-3xl border border-line bg-white p-5 sm:p-7"
          >
            {[
              ["Profiles", report.members],
              ["Approved", report.approved],
              ["Paid tier", report.paid],
            ].map(([label, n]) => (
              <div key={label} className="text-sm font-semibold text-steel">
                {label}
                <strong className="mt-1 block text-2xl font-extrabold text-ink tabular-nums sm:text-4xl">
                  {n.toLocaleString()}
                </strong>
              </div>
            ))}
          </section>
          <section className="grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl border border-line bg-white p-5">
              <h2 className="font-extrabold">Last 30 days</h2>
              <dl className="mt-3 divide-y divide-line">
                {[
                  ["New member profiles", report.new_members],
                  ["New conversations", report.matches],
                  ["Chat messages", report.messages],
                  ["Confirmed date plans", report.plans],
                  ["Active event RSVPs made", report.rsvps],
                ].map(([label, n]) => (
                  <div className="flex justify-between gap-3 py-2 text-sm" key={label}>
                    <dt>{label}</dt>
                    <dd className="font-bold tabular-nums">{n.toLocaleString()}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="rounded-3xl border border-line bg-white p-5">
              <h2 className="font-extrabold">Top cities by approved profiles</h2>
              {!report.cities?.length ? (
                <p className="mt-3 text-sm">No approved members yet.</p>
              ) : (
                <table className="mt-3 w-full text-sm">
                  <thead className="text-left text-xs text-steel">
                    <tr>
                      <th>City</th>
                      <th className="text-right">Total</th>
                      <th className="text-right">New in 30 days</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {report.cities.map((c) => (
                      <tr key={c.city + c.state}>
                        <td className="max-w-36 py-2 capitalize [overflow-wrap:anywhere]">
                          {c.city}, {c.state}
                        </td>
                        <td className="text-right font-bold tabular-nums">{c.members}</td>
                        <td className="text-right tabular-nums">{c.recent}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
          <CommunityControls
            owner={owner}
            listings={events.data as Listing[]}
            settings={settings.data as Settings[]}
            holds={holds.data ?? []}
          />
        </>
      )}
    </main>
  );
}
