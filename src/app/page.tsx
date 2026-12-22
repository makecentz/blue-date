import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { SwipeDemo } from "@/components/SwipeDemo";
import {
  CheckIcon, ClockIcon, CoinIcon, EyeIcon, HardHatIcon, HeartIcon, ShieldIcon, btn,
} from "@/components/ui";
import { LAUNCH_BADGE, TRADES } from "@/lib/plans";

const VALUES = [
  { title: "Work ethic", text: "Up before the sun and proud of it." },
  { title: "Respect", text: "Treat people right, on and off the app." },
  { title: "Loyalty", text: "Show up, keep your word, stay solid." },
  { title: "Family", text: "Take care of your household and your people." },
];

const STEPS = [
  { n: "1", title: "Apply", text: "Build your profile with clear photos. Trade pros add their trade, schedule and years on the job." },
  { n: "2", title: "Get reviewed", text: "Our membership team checks every profile and your ID. Trade pros earn a Trade Verified badge." },
  { n: "3", title: "Match and meet", text: "Match with verified members who understand early mornings and long shifts. Plan dates that fit both schedules." },
];

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-blue-gradient relative overflow-hidden text-white">
        <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-sky/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-52 -left-32 size-[480px] rounded-full bg-navy/60 blur-3xl" />
        <SiteHeader light />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pt-6 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-12">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wider backdrop-blur">
              <HardHatIcon className="size-4" /> Members-only · United States
            </span>
            <h1 className="mt-5 text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
              Date the ones who <span className="text-gradient">show up.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/85">
              Blue Date is where hardworking, verified blue collar singles meet the people who value a hard day&apos;s work. Find someone whose free time fits yours.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login?mode=signup" className={btn.white}>Apply free</Link>
              <Link href="#how" className={btn.glass}>How it works</Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-white/85">
              <li className="flex items-center gap-2"><CheckIcon className="size-4 text-sky" /> Every profile reviewed</li>
              <li className="flex items-center gap-2"><CheckIcon className="size-4 text-sky" /> ID verified members</li>
              <li className="flex items-center gap-2"><CheckIcon className="size-4 text-sky" /> Free to join</li>
            </ul>
          </div>
          <div className="relative">
            <div className="float absolute -left-2 top-10 z-10 hidden rounded-2xl bg-white p-3 text-ink shadow-card sm:block">
              <p className="flex items-center gap-2 text-xs font-bold"><EyeIcon className="size-4 text-blue" /> 3 people viewed you</p>
            </div>
            <div className="float absolute -right-2 bottom-28 z-10 hidden rounded-2xl bg-white p-3 text-ink shadow-card sm:block [animation-delay:1.2s]">
              <p className="flex items-center gap-2 text-xs font-bold"><HeartIcon className="size-4 text-blue" /> It&apos;s a match!</p>
            </div>
            <SwipeDemo />
          </div>
        </div>
      </section>

      {/* Trades marquee */}
      <section className="border-b border-line bg-white py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-2 px-5">
          {TRADES.slice(0, 14).map((t) => (
            <span key={t} className="rounded-full bg-ice px-3 py-1.5 text-xs font-semibold text-navy">{t}</span>
          ))}
        </div>
      </section>

      {/* Why */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-wider text-blue">Why Blue Date</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Stop chasing fast money. Start dating real.</h2>
          <p className="mt-4 text-steel">
            The men who wear Carhartt boots to work, get up at 5 AM and come home at 7 to take care of their household are out here. Blue Date puts them in one place, and checks that they&apos;re who they say they are.
          </p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-3">
          {[
            { Icon: HardHatIcon, title: "Real work, verified", text: "Licenses, union cards and work badges earn a Trade Verified badge. Men's profiles must work a trade." },
            { Icon: ShieldIcon, title: "Safer conversations", text: "ID checks for everyone, a membership team reviewing profiles, and chat that warns on money requests." },
            { Icon: ClockIcon, title: "Built for shift life", text: "Match by schedule: early days, nights, rotating or 24 on, 48 off. Plan dates that actually fit." },
          ].map(({ Icon, title, text }) => (
            <div key={title} className="rounded-[var(--radius-card)] bg-white p-7 shadow-card transition hover:-translate-y-1">
              <span className="grid size-12 place-items-center rounded-2xl bg-ice text-blue"><Icon className="size-6" /></span>
              <h3 className="mt-4 text-lg font-extrabold">{title}</h3>
              <p className="mt-2 text-sm text-steel">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="bg-white py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">How it works</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="relative rounded-[var(--radius-card)] bg-mist p-7">
                <span className="bg-blue-gradient grid size-11 place-items-center rounded-full text-lg font-extrabold text-white">{s.n}</span>
                <h3 className="mt-4 text-lg font-extrabold">{s.title}</h3>
                <p className="mt-2 text-sm text-steel">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 grid gap-4 rounded-[var(--radius-card)] bg-ink p-8 text-white sm:grid-cols-4">
            {VALUES.map((v) => (
              <div key={v.title}>
                <p className="text-lg font-extrabold text-sky">{v.title}</p>
                <p className="mt-1 text-sm text-white/75">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Viewed you teaser */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-blue">Viewed you</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">See who&apos;s checking you out</h2>
          <p className="mt-4 text-steel">
            Faces stay blurred until you reveal them. Your first reveal every day is free. After that, use a coin, or go Deluxe to see everyone.
          </p>
          <Link href="/pricing" className={`${btn.primary} mt-6`}>See plans and coins</Link>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {["#2f74ff", "#174ad1", "#4fa8ff", "#0b2a66", "#1e5eff", "#6fb6ff"].map((c, i) => (
            <div key={c} className="relative aspect-[3/4] overflow-hidden rounded-2xl shadow-soft" style={{ background: c }}>
              <div className={`absolute inset-0 ${i === 0 ? "" : "backdrop-blur-xl bg-white/10"}`} />
              <div className="absolute inset-0 grid place-items-center">
                {i === 0 ? (
                  <span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-blue">Revealed</span>
                ) : (
                  <span className="flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold text-ink"><CoinIcon className="size-3.5" /> 1</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="bg-blue-gradient py-20 text-white">
        <div className="mx-auto max-w-4xl px-5 text-center">
          <span className="rounded-full bg-amber px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-ink">{LAUNCH_BADGE}</span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">Free to join. Upgrade when you&apos;re ready.</h2>
          <div className="mt-10 grid gap-4 text-left sm:grid-cols-3">
            {[
              { name: "Free", price: "$0", text: "Profile, verification, likes, free match chat and 1 free reveal a day." },
              { name: "Deluxe", price: "$14.99/mo", text: "See who viewed and liked you, unlimited likes." },
              { name: "VIP", price: "$29.99/mo", text: "Everything in Deluxe, plus incognito, priority and 25 monthly coins." },
            ].map((p) => (
              <div key={p.name} className="rounded-3xl bg-white/10 p-6 ring-1 ring-white/20 backdrop-blur transition hover:bg-white/15">
                <p className="text-sm font-bold text-sky">{p.name}</p>
                <p className="mt-1 text-2xl font-extrabold">{p.price}</p>
                <p className="mt-2 text-sm text-white/80">{p.text}</p>
              </div>
            ))}
          </div>
          <Link href="/login?mode=signup" className={`${btn.white} mt-10`}>Apply free</Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
