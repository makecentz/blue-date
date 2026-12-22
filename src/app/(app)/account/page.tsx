import Link from "next/link";
import {
  CalendarBlankIcon,
  CaretRightIcon,
  GearIcon,
  ImagesIcon,
  MapPinIcon,
  PencilSimpleIcon,
  ShieldCheckIcon,
  SignOutIcon,
  SparkleIcon,
} from "@phosphor-icons/react/ssr";
import { CoinIcon, Photo, VerifiedBadge, btn } from "@/components/ui";
import { nowMs } from "@/lib/plans";
import { requireMember } from "@/lib/session";
import { completion, type Details } from "@/lib/profile-details";
import { openBillingPortal } from "@/app/pricing/actions";
import { CoinShop } from "./AccountActions";
import { VerifyIdButton } from "@/components/VerifyIdButton";

export const metadata = { title: "My account" };

const panel = "min-w-0 rounded-3xl border border-line bg-white p-5 sm:p-6";
const heading = "text-lg font-extrabold tracking-tight";

export default async function AccountPage(props: PageProps<"/account">) {
  const sp = await props.searchParams;
  const { supabase, profile: me } = await requireMember();
  const [{ data: ledger }, { data: creator }, { data: details }] = await Promise.all([
    supabase
      .from("coin_ledger")
      .select("delta, reason, created_at")
      .eq("user_id", me.id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.from("creators").select("id").eq("user_id", me.id).maybeSingle(),
    supabase.from("blue_date_profile_details").select("*").eq("user_id", me.id).maybeSingle<Details>(),
  ]);
  const now = nowMs();
  const { score, next } = completion(me, details);
  const timers = [
    ["Boost", me.boost_until],
    ["Incognito", me.incognito_until],
  ].filter(([, iso]) => iso && new Date(iso).getTime() > now) as [string, string][];
  return (
    <div className="@container space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">My account</h1>
        <Link
          className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-bold"
          href="/settings"
        >
          <GearIcon size={18} /> Settings
        </Link>
      </div>
      {sp.saved === "profile" && (
        <p role="status" className="rounded-2xl bg-ice p-4 text-sm font-bold text-blue">
          Your profile is up to date.
        </p>
      )}
      {sp.checkout === "success" && (
        <p role="status" className="rounded-2xl bg-ice p-4 text-sm font-bold text-blue">
          Checkout complete. Your balance will update once Stripe confirms payment.
        </p>
      )}
      <div className="grid items-start gap-5 @3xl:grid-cols-[minmax(260px,.88fr)_1.4fr]">
        <div className="min-w-0 space-y-5">
          <section className="overflow-hidden rounded-3xl border border-line bg-white">
            <div className="relative">
              <Photo src={me.photos[0]} name={me.display_name} className="aspect-[5/4] w-full" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 to-transparent p-5 pt-20 text-white">
                <div className="mb-2 flex flex-wrap gap-2">
                  {me.id_verified && <VerifiedBadge />}
                  {me.trade_verified && <VerifiedBadge trade />}
                </div>
                <h2 className="break-words text-2xl font-extrabold tracking-tight">{me.display_name}</h2>
                <p className="mt-1 inline-flex items-center gap-1 text-sm">
                  <MapPinIcon className="shrink-0" size={16} />
                  {me.city}, {me.state}
                </p>
              </div>
            </div>
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap justify-between gap-2 text-sm font-bold">
                <span>Profile completion</span>
                <span className="text-blue">{score}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-ice">
                <div style={{ width: score + "%" }} className="h-full rounded-full bg-blue" />
              </div>
              <p className="text-sm text-steel">{next || "Your profile covers all the basics."}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Link href="/account/edit" className={btn.primary + " flex-1 whitespace-nowrap !px-4"}>
                  <PencilSimpleIcon size={18} /> Edit profile
                </Link>
                <Link href={"/profile/" + me.id} className={btn.ghost + " flex-1 !px-3"}>
                  Preview
                </Link>
              </div>
            </div>
          </section>
          <section className={panel}>
            <h2 className={heading}>Profile tools</h2>
            <div className="mt-2 divide-y divide-line">
              {(
                [
                  ["/account/media", "Media library", ImagesIcon],
                  ["/assistant", "Profile coach", SparkleIcon],
                  ["/safety", "Safety center", ShieldCheckIcon],
                ] as const
              ).map(([href, label, Icon]) => (
                <Link
                  key={String(href)}
                  href={String(href)}
                  className="flex items-center gap-3 py-3 font-semibold hover:text-blue"
                >
                  <Icon size={21} className="text-blue" /> {String(label)}
                  <CaretRightIcon className="ml-auto" size={16} />
                </Link>
              ))}
            </div>
          </section>
          {!me.id_verified && (
            <section className={panel}>
              <h2 className={heading}>Verify your identity</h2>
              <p className="mt-2 text-sm text-steel">Use your ID and a selfie to earn a verification badge.</p>
              <VerifyIdButton className="mt-4" />
            </section>
          )}
        </div>
        <div className="min-w-0 space-y-5">
          <section className={panel}>
            <div className="flex items-center justify-between gap-3">
              <h2 className={heading + " flex items-center gap-2"}>
                <CalendarBlankIcon size={22} className="text-blue" /> Date availability
              </h2>
              <Link href="/account/edit#Schedule" className="text-sm font-bold text-blue">
                Edit
              </Link>
            </div>
            <p className="mt-2 text-sm text-steel">
              {me.availability.length
                ? "Members can see the time slots you share."
                : "Choose when you’re free so you can find matches on a similar schedule."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {me.availability.map((a) => (
                <span key={a} className="rounded-full bg-ice px-3 py-2 text-sm font-semibold text-navy">
                  {a}
                </span>
              ))}
              {!me.availability.length && (
                <Link href="/account/edit#Schedule" className="text-sm font-bold text-blue">
                  Choose my times
                </Link>
              )}
            </div>
          </section>
          <section className="overflow-hidden rounded-3xl border border-line bg-white">
            <div className="bg-blue-gradient flex flex-wrap items-center justify-between gap-5 p-6 text-white">
              <div>
                <p className="text-sm font-semibold">Coin balance</p>
                <p className="mt-1 flex items-center gap-2 text-4xl font-extrabold">
                  <CoinIcon className="size-8" /> {me.coins}
                </p>
              </div>
              <Link href="/pricing#coins" className={btn.white}>
                Buy coins
              </Link>
            </div>
            <div className="space-y-4 p-4 sm:p-6">
              <h2 className={heading}>Use your coins</h2>
              <CoinShop coins={me.coins} />
              {timers.map(([label, date]) => (
                <p key={label} className="text-sm">
                  {label} active until {new Date(date).toLocaleString("en-US", { timeZone: "UTC" })} UTC
                </p>
              ))}
              <details className="border-t border-line pt-4 text-sm">
                <summary className="cursor-pointer font-bold">Recent transactions</summary>
                {!ledger?.length && (
                  <p className="mt-3 text-steel">Your first coin transaction will appear here.</p>
                )}
                <ul className="mt-3 divide-y divide-line">
                  {ledger?.map((entry, i) => (
                    <li key={i} className="flex justify-between gap-4 py-2">
                      <span className="capitalize">{entry.reason.replace(/_/g, " ")}</span>
                      <b>
                        {entry.delta > 0 ? "+" : ""}
                        {entry.delta}
                      </b>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          </section>
          <section className={panel}>
            <h2 className={heading + " capitalize"}>{me.tier} membership</h2>
            {me.tier === "free" ? (
              <>
                <p className="mt-2 text-sm text-steel">
                  Messaging your matches is free. Upgrade to see who likes you and browse with more filters.
                </p>
                <Link href="/pricing" className={btn.outline + " mt-4"}>
                  Compare plans
                </Link>
              </>
            ) : (
              <form action={openBillingPortal} className="mt-4">
                <button className={btn.outline}>Manage billing</button>
              </form>
            )}
          </section>
        </div>
      </div>
      <footer className="flex flex-wrap items-center gap-5 border-t border-line pt-5 text-sm font-semibold text-blue">
        <Link href="/support">Support, refunds and account deletion</Link>
        {creator ? <Link href="/creator">Creator dashboard</Link> : <Link href="/creators">Become a partner</Link>}
        {me.is_admin && <Link href="/admin">Admin</Link>}
        <form action="/auth/signout" method="post" className="sm:ml-auto">
          <button className="flex items-center gap-2 py-2 text-steel">
            <SignOutIcon size={17} /> Sign out
          </button>
        </form>
      </footer>
    </div>
  );
}
