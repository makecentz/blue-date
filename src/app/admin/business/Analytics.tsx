import { estimateMonthly, type loadAnalytics } from "./insights";

const percent = (part: number, total: number) => (total ? ((100 * part) / total).toFixed(1) + "%" : "—");
const usd = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const panel = "min-w-0 rounded-3xl border border-line bg-white p-5 sm:p-6";
const heading = "text-lg font-extrabold tracking-tight";
const dateLabel = (date: string) =>
  new Date(date).toLocaleString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export function Analytics({
  data,
  report,
}: {
  data: Awaited<ReturnType<typeof loadAnalytics>>;
  report: Record<string, number>;
}) {
  const { signups, active, returning, eligible, refunded } = data;
  const peak = Math.max(1, ...(signups?.days.map((d) => d.count) ?? []));
  const [low, high] = estimateMonthly(report.deluxe, report.vip);
  return (
    <>
      <section className={panel} aria-labelledby="signup-h">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="signup-h" className={heading}>
            New profiles · 30 days
          </h2>
          {signups && (
            <span className="text-sm font-bold text-blue">{signups.total.toLocaleString()} signups</span>
          )}
        </div>
        {signups ? (
          <>
            <div className="mt-6 flex h-36 items-end gap-0.5 border-b border-line sm:gap-1" aria-hidden>
              {signups.days.map((d) => (
                <div
                  key={d.date}
                  title={dateLabel(d.date) + " · " + d.count}
                  className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1"
                >
                  {!!d.count && (
                    <span className="hidden text-center text-[11px] font-bold tabular-nums md:block">
                      {d.count < 1000 ? d.count : ""}
                    </span>
                  )}
                  <div
                    className={"rounded-t-md " + (d.count ? "bg-blue" : "bg-line")}
                    style={{ height: d.count ? "max(4px, " + (d.count / peak) * 82 + "%)" : "2px" }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-steel">
              {[0, 7, 14, 21, 29].map((i) => (
                <time key={i} dateTime={signups.days[i].date}>
                  {dateLabel(signups.days[i].date)}
                </time>
              ))}
            </div>
            <p className="mt-4 text-xs leading-5 text-steel">
              UTC calendar days, including today so far. Counts include existing non-staff profiles created during
              this period, including pending applications.
            </p>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-bold text-blue">Show daily counts</summary>
              <dl className="mt-3 grid gap-x-6 text-sm tabular-nums sm:grid-cols-2 lg:grid-cols-3">
                {[...signups.days].reverse().map((d) => (
                  <div key={d.date} className="flex justify-between border-t border-line py-2">
                    <dt>{d.date}</dt>
                    <dd className="font-bold">{d.count.toLocaleString()}</dd>
                  </div>
                ))}
              </dl>
            </details>
          </>
        ) : (
          <p className="mt-3 text-sm">Daily signup counts are currently unavailable.</p>
        )}
      </section>
      <div className="grid items-stretch gap-4 md:grid-cols-3">
        <section className={panel}>
          <h2 className={heading}>Signup conversion</h2>
          {signups ? (
            <>
              <p className="mt-3 text-2xl font-extrabold tabular-nums">{percent(signups.paid, signups.total)}</p>
              <p className="mt-2 text-sm">
                {signups.paid} of {signups.total} new profiles are currently approved with a paid tier.
              </p>
              <p className="mt-2 text-xs leading-5 text-steel">
                Of the same 30 days of signups, {signups.approved} are approved (
                {percent(signups.approved, signups.total)}). Tier status can include trials.
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm">Signup conversion is unavailable.</p>
          )}
        </section>
        <section className={panel}>
          <h2 className={heading}>Returning · 7 days</h2>
          {active !== null && returning !== null && eligible !== null ? (
            <>
              <p className="mt-3 text-2xl font-extrabold tabular-nums">{returning.toLocaleString()}</p>
              <p className="mt-2 text-sm">
                {active} active out of {eligible} approved members sharing their activity.
              </p>
              <p className="mt-2 text-xs leading-5 text-steel">
                Returning means a member created their profile before this week-long window and was seen in it.
                Only opt-ins count.
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm">Opt-in activity is unavailable.</p>
          )}
        </section>
        <section className={panel}>
          <h2 className={heading}>Monthly revenue estimate</h2>
          <p className="mt-3 text-xl font-extrabold tabular-nums">
            {usd(low)}
            {low !== high && " – " + usd(high)}
          </p>
          <p className="mt-2 text-sm">{refunded !== null && refunded + " refunded receipts to date."}</p>
          <p className="mt-2 text-xs leading-5 text-steel">
            List prices for approved Deluxe and VIP members. The range reflects six-month vs. monthly Deluxe
            pricing. Assumes full payment before discounts, refunds, fees or trial adjustments.
          </p>
        </section>
      </div>
    </>
  );
}
