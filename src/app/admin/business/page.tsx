import { nowMs } from "@/lib/plans";
import { loadAnalytics } from "./insights";
import { Analytics } from "./Analytics";
import Link from "next/link";
import { Workspace } from "@/components/Workspace";
import { notFound } from "next/navigation";
import { getStaffSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { Mfa } from "../Mfa";
import { HomepageEditor, MoneyCheck, PromotionForm } from "./Controls";

export const metadata = { title: "Business administration" };

const usd = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const panel = "min-w-0 rounded-3xl border border-line bg-white p-5 sm:p-6";
function Metrics({ title, rows }: { title: string; rows: [string, string | number][] }) {
  return (
    <section className={panel}>
      <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
      <dl className="mt-3 divide-y divide-line">
        {rows.map(([name, value]) => (
          <div className="flex flex-wrap justify-between gap-2 py-2.5 text-sm" key={name}>
            <dt>{name}</dt>
            <dd className="font-bold tabular-nums">{value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default async function BusinessPage({ searchParams }: { searchParams: Promise<{ member?: string }> }) {
  const { staff, needsMfa } = await getStaffSession();
  if (!staff || staff.staff_role !== "owner") notFound();
  if (needsMfa) return <Mfa />;
  const selected = (await searchParams).member;
  const target =
    typeof selected === "string" && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(selected)
      ? selected
      : "";
  const db = createServiceClient();
  const [metrics, home, history, person, consent, stats] = await Promise.all([
    db.rpc("blue_date_business_report"),
    db.from("blue_date_homepage").select("headline,intro,announcement,image,revision").single(),
    db
      .from("blue_date_promotions")
      .select("id,recipient,kind,amount,reason,awarded_at,withdrawn_at")
      .order("awarded_at", { ascending: false })
      .limit(15),
    target
      ? db
          .from("profiles")
          .select("id,display_name")
          .eq("id", target)
          .eq("status", "approved")
          .eq("id_verified", true)
          .eq("is_admin", false)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    target
      ? db.from("blue_date_feature_optins").select("member_id").eq("member_id", target).maybeSingle()
      : Promise.resolve({ data: null }),
    loadAnalytics(db, nowMs()),
  ]);
  const report = metrics.data as Record<string, number>;
  const mode = !process.env.STRIPE_SECRET_KEY
    ? "Stripe unavailable"
    : process.env.STRIPE_SECRET_KEY.includes("_test_")
      ? "Stripe test mode"
      : "Stripe live mode";
  return (
    <Workspace actions={
      <>
        <Link href="/admin">Back to administration</Link>
        <Link href="/admin/community">Community and events</Link>
      </>
    }>
    <main className="mx-auto max-w-6xl space-y-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold sm:text-[2.65rem]">Business <span className="text-blue">overview</span></h1>
        <span className="rounded-full bg-ice px-3 py-2 text-sm font-bold text-blue">{mode}</span>
      </header>
      {metrics.error || home.error || history.error ? (
        <p className={panel} role="alert">
          Business controls are unavailable. Confirm the database migration and refresh.
        </p>
      ) : (
        <>
          <div className="grid items-start gap-4 md:grid-cols-3">
            <Metrics
              title="Approved members"
              rows={[
                ["Total approved", report.members],
                ["Free", report.members - report.deluxe - report.vip],
                ["Deluxe", report.deluxe],
                ["VIP", report.vip],
                [
                  "Paid tier share",
                  report.members ? (((report.deluxe + report.vip) * 100) / report.members).toFixed(1) + "%" : "—",
                ],
              ]}
            />
            <Metrics
              title="Safety & review"
              rows={[
                ["ID verified", report.verified],
                ["Pending profiles", report.pending],
                ["Open reports", report.reports],
                ["Urgent reports", report.urgent],
                ["Safety cases", report.safety],
                ["Banned profiles", report.banned],
              ]}
            />
            <Metrics
              title="Ledger"
              rows={[
                ["Coins sold · 30 days", report.sold],
                ["Refunds to date", usd(report.refunds)],
                ["Commission on hold", usd(report.commission_held)],
                ["Commission due", usd(report.commission_due)],
                ["Marked paid", usd(report.commission_paid)],
              ]}
            />
          </div>
          <Analytics data={stats} report={report} />
          <MoneyCheck />
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <HomepageEditor copy={home.data} />
            <section className={panel + " space-y-4"} id="promotions">
              <h2 className="text-xl font-extrabold tracking-tight">Member promotions</h2>
              <p className="text-sm leading-6">
                Choose an approved, ID-verified member from the admin directory. Staff are excluded. Each member
                can receive one promotion every 24 hours.
              </p>
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-mist p-4 text-xs">
                <div>
                  Coins awarded · 24h<b className="mt-1 block text-lg">{report.credits} / 100</b>
                </div>
                <div>
                  Features · 24h<b className="mt-1 block text-lg">{report.features} / 10</b>
                </div>
              </div>
              <form method="get" action="/admin/business#promotions" className="space-y-2">
                <label className="block text-sm font-bold" htmlFor="member">
                  Member ID
                </label>
                <div className="flex gap-2">
                  <input
                    id="member"
                    name="member"
                    autoComplete="off"
                    defaultValue={target}
                    required
                    maxLength={36}
                    className="min-w-0 flex-1 rounded-xl border border-line px-3 py-2 text-sm"
                  />
                  <button className="rounded-full bg-ice px-4 py-2 text-sm font-bold text-blue">Look up</button>
                </div>
              </form>
              {person.data && target !== staff.id && target !== process.env.BLUE_DATE_OWNER_ID ? (
                <PromotionForm member={person.data} opted={!!consent.data} key={target} />
              ) : (
                selected && (
                  <p role="status" className="text-sm">
                    No eligible member found for this ID.
                  </p>
                )
              )}
            </section>
          </div>
          <section className={panel}>
            <h2 className="text-xl font-extrabold tracking-tight">Recent promotions</h2>
            {!history.data?.length ? (
              <p className="mt-2 text-sm text-steel">No promotions awarded.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {history.data.map((h) => (
                  <li
                    key={h.id}
                    className="grid gap-2 py-3 text-sm [overflow-wrap:anywhere] md:grid-cols-[11rem_12rem_1fr]"
                  >
                    <span className="text-steel">
                      {new Date(h.awarded_at).toISOString().slice(0, 16).replace("T", " ")} UTC
                    </span>
                    <b>
                      {h.kind === "coins"
                        ? h.amount + " coins"
                        : h.withdrawn_at
                          ? "Feature withdrawn"
                          : "1-hour feature"}
                    </b>
                    <div>
                      {h.reason}
                      <span className="mt-1 block text-xs text-steel">{h.recipient ?? "Member removed"}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
    </Workspace>
  );
}
