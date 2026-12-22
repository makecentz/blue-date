import { redirect } from "next/navigation";
import Link from "next/link";
import { CoinIcon, Photo, VerifiedBadge, btn } from "@/components/ui";
import { nowMs } from "@/lib/plans";
import { requireMember } from "@/lib/session";
import { openBillingPortal } from "@/app/pricing/actions";
import { CoinShop } from "./AccountActions";
import { VerifyIdButton } from "@/components/VerifyIdButton";

export const metadata = { title: "My account" };

async function saveTimes(form: FormData) {
  "use server";
  const { supabase, profile } = await requireMember();
  await supabase.from("profiles").update({ availability: form.getAll("slot") }).eq("id", profile.id).throwOnError();
  redirect("/account?saved=times");
}

export default async function AccountPage(props: PageProps<"/account">) {
  const sp = await props.searchParams;
  const { supabase, profile: me } = await requireMember();
  const [{ data: ledger }, { data: creator }] = await Promise.all([
    supabase.from("coin_ledger").select("delta, reason, created_at").eq("user_id", me.id).order("created_at", { ascending: false }).limit(10),
    supabase.from("creators").select("id").eq("user_id", me.id).maybeSingle(),
  ]);
  const now = nowMs();
  const active = (iso: string | null) => (iso && new Date(iso).getTime() > now ? new Date(iso) : null);
  const timers = [
    ["Boost", active(me.boost_until)],
    ["Incognito", active(me.incognito_until)],

  ].filter(([, d]) => d) as [string, Date][];

  return (
    <div className="space-y-5">
      <Link className="font-bold text-blue" href="/support">Support, refunds and account deletion</Link>
      <form action={saveTimes} className="space-y-3 rounded-3xl bg-white p-5 shadow-soft">
        <h2 className="text-lg font-extrabold">When are you free for a date?</h2>
        <p className="text-sm text-steel">Other members can see times you have in common. Clear all choices to opt out.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {["Weekday mornings","Weekday afternoons","Weekday evenings","Weekend mornings","Weekend afternoons","Weekend evenings"].map(slot =>
            <label key={slot}><input type="checkbox" name="slot" value={slot} defaultChecked={me.availability?.includes(slot)} /> {slot}</label>)}
        </div>
        <button className={btn.primary}>Save availability</button>
        {sp.saved === "times" && <p role="status">Availability saved</p>}
      </form>
      {sp.checkout === "success" && (
        <p className="pop-in rounded-2xl bg-ice p-4 text-sm font-bold text-blue">Payment received. Your purchase will show up in a few seconds.</p>
      )}
      <div className="flex items-center gap-4">
        <Photo src={me.photos[0]} name={me.display_name} className="size-20 rounded-full ring-4 ring-white shadow-card" />
        <div>
          <h1 className="text-2xl font-extrabold">{me.display_name}</h1>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {me.id_verified && <VerifiedBadge />}
            {me.trade_verified && <VerifiedBadge trade />}
            <span className="rounded-full bg-navy px-2 py-0.5 text-[11px] font-bold uppercase text-white">{me.tier}</span>
          </div>
        </div>
      </div>

      {!me.id_verified && (
        <section className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft ring-2 ring-sky">
          <h2 className="font-extrabold">Get your ID Verified badge</h2>
          <p className="mt-1 text-sm text-steel">Verified members get more matches. Takes about 2 minutes with your ID and a selfie.</p>
          <VerifyIdButton className="mt-4" />
        </section>
      )}

      <section className="bg-blue-gradient rounded-[var(--radius-card)] p-6 text-white shadow-card">
        <p className="text-sm font-semibold text-white/80">Coin balance</p>
        <p className="mt-1 flex items-center gap-2 text-4xl font-extrabold"><CoinIcon className="size-9" /> {me.coins}</p>
        <Link href="/pricing#coins" className={`${btn.white} mt-4 !py-2.5 text-sm`}>Buy coins</Link>
        {timers.length > 0 && (
          <ul className="mt-4 space-y-1 text-sm">
            {timers.map(([label, d]) => (
              <li key={label}>{label} on until {d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-extrabold">Spend coins</h2>
        <CoinShop coins={me.coins} />
      </section>

      <section className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
        <h2 className="font-extrabold">Membership</h2>
        {me.tier === "free" ? (
          <>
            <p className="mt-1 text-sm text-steel">Unlock chat, see who viewed and liked you, and more.</p>
            <Link href="/pricing" className={`${btn.primary} mt-4 w-full`}>Upgrade</Link>
          </>
        ) : (
          <form action={openBillingPortal} className="mt-3">
            <button className={`${btn.outline} w-full`}>Manage billing</button>
          </form>
        )}
      </section>

      {ledger && ledger.length > 0 && (
        <section className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
          <h2 className="font-extrabold">Coin history</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {ledger.map((l, i) => (
              <li key={i} className="flex justify-between py-2">
                <span className="capitalize text-steel">{l.reason.replace(/_/g, " ")}</span>
                <span className={`font-bold ${l.delta > 0 ? "text-blue" : ""}`}>{l.delta > 0 ? "+" : ""}{l.delta}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Link href="/safety" className={`${btn.ghost} bg-white shadow-soft`}>Safety tips</Link>
        {creator ? <Link href="/creator" className={`${btn.ghost} bg-white shadow-soft`}>Creator dashboard</Link> : <Link href="/creators" className={`${btn.ghost} bg-white shadow-soft`}>Become a partner</Link>}
        {me.is_admin && <Link href="/admin" className={`${btn.ghost} col-span-2 bg-white shadow-soft`}>Admin</Link>}
      </div>
      <form action="/auth/signout" method="post">
        <button className="w-full py-3 text-sm font-semibold text-steel">Sign out</button>
      </form>
    </div>
  );
}
