import Link from "next/link";
import { MemberTitle } from "@/components/MemberTitle";
import {
  CalendarBlankIcon,
  CaretRightIcon,
  GearIcon,
  ImagesIcon,
  ArrowRightIcon,
  BookmarkSimpleIcon,
  CalendarHeartIcon,
  EyeIcon,
  LightningIcon,
  SealCheckIcon,
  PencilSimpleIcon,
  ShieldCheckIcon,
  SignOutIcon,
  SparkleIcon,
} from "@phosphor-icons/react/ssr";
import { BlueBanner, primaryLink, roundLink, softPanel } from "./MemberUI";
import { CoinIcon, Photo, VerifiedBadge, btn } from "@/components/ui";
import { nowMs } from "@/lib/plans";
import { requireMember } from "@/lib/session";
import { completion, type Details } from "@/lib/profile-details";
import { openBillingPortal } from "@/app/pricing/actions";
import { CoinShop } from "./AccountActions";

export const metadata = { title: "My profile" };

const panel = softPanel + " min-w-0 p-5 sm:p-6";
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
  const today = new Date(now).toISOString().slice(0, 10);
  const age = Number(today.slice(0, 4)) - Number(me.birthdate.slice(0, 4)) - Number(today.slice(5) < me.birthdate.slice(5));
  const { score, next } = completion(me, details);
  const timers = [
    ["Boost", me.boost_until],
    ["Incognito", me.incognito_until],
  ].filter(([, iso]) => iso && new Date(iso).getTime() > now) as [string, string][];
  return (
    <div className="@container space-y-3 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MemberTitle group="profile">My <span className="text-blue">profile</span></MemberTitle>
        <Link href="/settings" className={roundLink} aria-label="Settings">
          <GearIcon size={21} />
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
        <div className="min-w-0 space-y-4">
          <section className="member-orbits rounded-[28px] border border-line p-4 pt-6 text-center shadow-card sm:p-6">
            <div className="mx-auto size-[114px] rounded-full bg-linear-to-br from-sky via-blue to-blue-600 p-[3px] shadow-[0_12px_24px_-9px_#0b4eb85c] sm:size-36">
              <Photo src={me.photos[0]} name={me.display_name} className="size-full rounded-full border-[3px] border-white" />
            </div>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere]">
              {me.display_name}, {age}{" "}
              {me.id_verified && <SealCheckIcon aria-label="ID verified" weight="fill" size={23} className="inline align-[-3px] text-blue" />}
            </h2>
            <p className="mt-1 text-sm font-medium text-steel">
              {[details?.occupation || me.trade, [me.city, me.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
            </p>
            {me.trade_verified && <div className="mt-1"><VerifiedBadge trade /></div>}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link href="/account/edit" className={primaryLink}>
                Edit profile <PencilSimpleIcon size={17} weight="bold" />
              </Link>
              <Link href={"/profile/" + me.id} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-white text-sm font-extrabold hover:bg-ice">
                Preview <EyeIcon size={18} weight="bold" />
              </Link>
            </div>
          </section>
          <section className={softPanel + " space-y-2.5 p-4 text-sm"}>
            <div className="flex justify-between gap-2 font-extrabold">
              <h3>Profile strength</h3>
              <span className="text-blue">{score}%</span>
            </div>
            <div role="progressbar" aria-label="Profile strength" aria-valuenow={score} className="h-2 overflow-hidden rounded-full bg-ice">
              <div style={{ width: score + "%" }} className="h-full rounded-full bg-linear-to-r from-[#438bff] to-[#164ee5]" />
            </div>
            <p className="text-steel">{next || "Your profile covers all the basics."}</p>
          </section>
          <BlueBanner className="flex items-center justify-between gap-2 p-4">
            <div>
              <p className="text-[11px] font-extrabold tracking-widest uppercase">Blue Date {me.tier}</p>
              <Link href="/pricing#coins" className="mt-1 inline-block text-lg font-extrabold tracking-tight">
                {me.coins} {me.coins === 1 ? "coin" : "coins"} available
              </Link>
            </div>
            <Link href="/pricing" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#fff] px-4 text-sm font-extrabold text-[#174ad1]">
              Manage <ArrowRightIcon size={17} weight="bold" />
            </Link>
          </BlueBanner>
          <section aria-label="Profile tools" className={softPanel + " divide-y divide-line px-4 py-1"}>
            {([
              ["/account/media", "Media library", ImagesIcon],
              ["/account/edit#Schedule", "Work & availability", CalendarHeartIcon],
              ["/favorites", "Favorites", BookmarkSimpleIcon],
              ["/viewed", "Profile visitors", EyeIcon],
              ["/account/boost", "Boost my profile", LightningIcon],
              ["/assistant", "Profile coach", SparkleIcon],
              ["/safety", "Safety center", ShieldCheckIcon],
            ] as const).map(([href, label, Icon]) => (
              <Link key={href} href={href} className="flex min-h-[60px] items-center gap-3 py-2 text-[15px] font-extrabold tracking-tight hover:text-blue">
                <span className="grid size-9 place-items-center rounded-full bg-ice text-blue"><Icon size={20} weight="duotone" /></span>
                {label}
                <CaretRightIcon className="ml-auto text-steel" size={16} />
              </Link>
            ))}
          </section>
          {!me.id_verified && (
            <section className={panel}>
              <h2 className={heading}>Verify your identity</h2>
              <p className="mt-2 text-sm text-steel">Use your ID and a selfie to earn a verification badge.</p>
              <Link href="/verify" className={primaryLink + " mt-4"}>Verify identity</Link>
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
                  Upgrade to chat with matches who are also members, see who likes you and browse with more filters.
                </p>
                <Link href="/pricing" className={btn.outline + " mt-4"}>
                  Compare plans
                </Link>
              </>
            ) : process.env.NODE_ENV === "development" && !process.env.STRIPE_SECRET_KEY ? (
              <p className="mt-2 text-sm text-steel">Open Blue Date Beta to manage billing.</p>
            ) : (
              <form action={openBillingPortal} className="mt-4">
                <button className={btn.outline}>Manage billing</button>
              </form>
            )}
          </section>
        </div>
      </div>
      <footer className="flex flex-wrap items-center gap-5 border-t border-line pt-5 text-sm font-semibold text-blue">
        <Link href="/support">Support and refunds</Link>
        <Link href="/delete-account">Delete my account</Link>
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
