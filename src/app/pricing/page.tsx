import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { CheckIcon, CoinIcon, btn } from "@/components/ui";
import { COIN_ACTIONS, COIN_PACKS, DELUXE_FEATURES, FREE_FEATURES, LAUNCH_BADGE, PLANS, VIP_FEATURES } from "@/lib/plans";
import { startCheckout } from "./actions";

export const metadata = { title: "Pricing and coins" };

function Buy({ item, label, variant = "primary" }: { item: string; label: string; variant?: keyof typeof btn }) {
  return (
    <form action={startCheckout}>
      <input type="hidden" name="item" value={item} />
      <button className={`${btn[variant]} w-full`}>{label}</button>
    </form>
  );
}

export default function PricingPage() {
  return (
    <div className="bg-mist">
      <div className="bg-blue-gradient pb-28 text-white">
        <SiteHeader light />
        <div className="mx-auto max-w-3xl px-5 pt-8 text-center">
          <span className="rounded-full bg-amber px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-ink">{LAUNCH_BADGE}</span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">Free to join. Pay for the extras.</h1>
          <p className="mt-4 text-white/80">Safety is always free. Chat, seeing who viewed and liked you, and other pro features come with Deluxe, VIP or coins.</p>
        </div>
      </div>

      <div className="mx-auto -mt-20 grid max-w-6xl gap-5 px-5 md:grid-cols-3">
        <PlanCard name="Free" price="$0" period="forever" features={FREE_FEATURES} cta={<a href="/login?mode=signup" className={`${btn.outline} w-full`}>Apply free</a>} />
        <PlanCard
          name="Deluxe"
          price={PLANS.deluxe_monthly.price}
          period={PLANS.deluxe_monthly.period}
          features={DELUXE_FEATURES}
          highlight
          cta={
            <div className="space-y-2">
              <Buy item="deluxe_monthly" label="Get Deluxe" variant="white" />
              <Buy item="deluxe_6mo" label={`${PLANS.deluxe_6mo.price} for 6 months`} variant="glass" />
            </div>
          }
        />
        <PlanCard name="VIP" price={PLANS.vip_monthly.price} period={PLANS.vip_monthly.period} features={VIP_FEATURES} cta={<Buy item="vip_monthly" label="Get VIP" />} />
      </div>

      <section id="coins" className="mx-auto max-w-6xl scroll-mt-10 px-5 py-20">
        <div className="text-center">
          <p className="text-sm font-bold uppercase tracking-wider text-blue">Coins</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Pay as you go</h2>
          <p className="mx-auto mt-3 max-w-xl text-steel">
            Prepay for coins and spend them when you want. Faces in &ldquo;Viewed you&rdquo; stay blurred, your first reveal each day is free, and each extra reveal costs 1 coin.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {(Object.keys(COIN_PACKS) as (keyof typeof COIN_PACKS)[]).map((k, i) => {
            const p = COIN_PACKS[k];
            return (
              <div key={k} className={`relative rounded-[var(--radius-card)] bg-white p-6 text-center shadow-card transition hover:-translate-y-1 ${i === 2 ? "ring-2 ring-blue" : ""}`}>
                {i === 2 && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-blue px-3 py-1 text-[11px] font-extrabold text-white">Best value</span>}
                <div className="flex justify-center -space-x-2">
                  {Array.from({ length: Math.min(3, i + 1) }).map((_, j) => <CoinIcon key={j} className="size-10 drop-shadow" />)}
                </div>
                <p className="mt-3 text-3xl font-extrabold">{p.coins} coins</p>
                <p className="text-steel">{p.price} · {p.perCoin} each</p>
                <div className="mt-5"><Buy item={k} label={`Buy for ${p.price}`} variant={i === 2 ? "primary" : "outline"} /></div>
              </div>
            );
          })}
        </div>
        <div className="mt-10 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-card">
          <h3 className="border-b border-line px-6 py-4 font-extrabold">What you can do with coins</h3>
          <ul className="divide-y divide-line">
            {COIN_ACTIONS.map((a) => (
              <li key={a.key} className="flex items-center justify-between gap-4 px-6 py-3.5 text-sm">
                <span>{a.label}</span>
                <span className="flex shrink-0 items-center gap-1 font-extrabold"><CoinIcon className="size-4" /> {a.cost}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-6 text-center text-xs text-steel">
          Subscriptions renew automatically and are billed in US dollars. Cancel anytime in your account. Coins are one-time purchases, don&apos;t expire, and have no cash value. <span className="block text-sm [&_a]:underline"><Link href="/refunds">Billing and refunds</Link></span>
        </p>
      </section>
      <SiteFooter />
    </div>
  );
}

function PlanCard({ name, price, period, features, cta, highlight = false }: {
  name: string; price: string; period: string; features: string[]; cta: React.ReactNode; highlight?: boolean;
}) {
  return (
    <div className={`flex flex-col rounded-[var(--radius-card)] p-7 shadow-card ${highlight ? "bg-navy text-white ring-4 ring-sky/40 md:-translate-y-4" : "bg-white"}`}>
      <div className="flex items-center justify-between">
        <p className={`text-lg font-extrabold ${highlight ? "text-sky" : "text-blue"}`}>{name}</p>
        {highlight && <span className="rounded-full bg-sky px-2.5 py-1 text-[11px] font-extrabold text-ink">Most popular</span>}
      </div>
      <p className="mt-2 text-4xl font-extrabold">{price}<span className={`ml-1 text-base font-semibold ${highlight ? "text-white/60" : "text-steel"}`}>{period}</span></p>
      <ul className="mt-6 flex-1 space-y-3">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5 text-sm">
            <CheckIcon className={`mt-0.5 size-4 shrink-0 ${highlight ? "text-sky" : "text-blue"}`} /> {f}
          </li>
        ))}
      </ul>
      <div className="mt-7">{cta}</div>
    </div>
  );
}
