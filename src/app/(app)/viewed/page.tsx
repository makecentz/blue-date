import Link from "next/link";
import { ClockCounterClockwiseIcon, EyeIcon, EyeSlashIcon } from "@phosphor-icons/react/ssr";
import { nowMs } from "@/lib/plans";
import { isPaid, requireMember } from "@/lib/session";
import { BlueBanner, MemberHeader, roundLink, softPanel } from "../account/MemberUI";
import { VisitorList } from "./VisitorList";
import { prepareVisits, type VisitorRow } from "./visits";

export const metadata = { title: "Profile visitors" };

export default async function ViewedPage({ searchParams }: PageProps<"/viewed">) {
  const history = (await searchParams).tab === "history";
  const { supabase, profile: me } = await requireMember();
  const { data } = await supabase.rpc(history ? "blue_date_history" : "get_viewers").throwOnError();
  const paid = isPaid(me);
  const now = nowMs();
  const { visits, free, weekly } = prepareVisits((data ?? []) as VisitorRow[], history, paid, now);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <MemberHeader title={history ? "Recently viewed" : "Visitors"} action={
        <Link href={history ? "/viewed" : "/viewed?tab=history"} className={roundLink} aria-label={history ? "Profile visitors" : "Recently viewed profiles"}>
          {history ? <EyeIcon size={20} /> : <ClockCounterClockwiseIcon size={20} />}
        </Link>
      } />
      <BlueBanner className="p-5 sm:p-7">
        <p className="flex items-center gap-2 text-[11px] font-extrabold tracking-widest uppercase">
          <EyeIcon weight="fill" size={19} /> Last 7 days
        </p>
        <p className="mt-2 text-3xl font-extrabold tracking-tight">
          {weekly}{weekly === 100 ? "+" : ""} {history ? (weekly === 1 ? "profile viewed" : "profiles viewed") : (weekly === 1 ? "profile visitor" : "profile visitors")}
        </p>
        <p className="mt-3 text-sm">
          {history ? "Your last 100 visits, excluding private browsing." : paid ? "Your membership includes every visitor." : (
            <Link className="underline underline-offset-4" href="/pricing">See who stopped by with Deluxe.</Link>
          )}
        </p>
      </BlueBanner>
      {visits.length ? (
        <VisitorList visits={visits} coins={me.coins} free={free} now={now} />
      ) : (
        <div className={softPanel + " p-6 text-center"}>
          <h2 className="text-lg font-extrabold">{history ? "No recent visits" : "No visitors yet"}</h2>
          <p className="mt-2 text-sm leading-relaxed text-steel">
            {history ? "Profiles you visit will appear here." : "Add photos or answer a prompt to help people get to know you."}
          </p>
          <Link href={history ? "/discover" : "/account/edit"} className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-blue">
            {history ? "Discover people" : "Improve your profile"}
          </Link>
        </div>
      )}
      <div className="space-y-2 text-center">
        <Link href="/settings" className="flex min-h-[54px] items-center justify-center gap-2 rounded-full border border-line bg-white text-sm font-extrabold hover:bg-ice">
          Manage visibility <EyeSlashIcon size={17} weight="bold" />
        </Link>
        <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-blue" href={history ? "/viewed" : "/viewed?tab=history"}>
          {history ? "See who visited you" : "Recently viewed profiles"}
        </Link>
      </div>
    </div>
  );
}
