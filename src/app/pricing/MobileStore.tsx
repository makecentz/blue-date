"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CaretLeftIcon,
  CheckCircleIcon,
  CrownIcon,
  HeartIcon,
  InfoIcon,
  LightningIcon,
  QuestionIcon,
  StarIcon,
} from "@phosphor-icons/react";
import { BlueBanner, MemberHeader, roundLink, sectionTitle, softPanel } from "../(app)/account/MemberUI";
import { btn } from "@/components/ui";
import {
  COIN_ACTIONS,
  COIN_PACKS,
  DELUXE_FEATURES,
  FREE_FEATURES,
  PLANS,
  VIP_FEATURES,
  type CoinPackKey,
  type PlanKey,
} from "@/lib/plans";
import { openBillingPortal, startCheckout } from "./actions";
import { CheckoutButton } from "./CheckoutButton";

type Access = {
  tier: "free" | "deluxe" | "vip" | null;
  testMode: boolean;
  preview: boolean;
  account: string;
  access: string;
};

const plans = {
  free: { name: "Free", caption: "Browse and match.", features: FREE_FEATURES },
  deluxe: { name: "Deluxe", caption: "Chat with your matches. Swipe without limits.", features: DELUXE_FEATURES },
  vip: { name: "VIP", caption: "Browse privately and get priority in matching.", features: VIP_FEATURES },
};

function Purchase({ member, item, label }: {
  member: Access;
  item: PlanKey | CoinPackKey | "free";
  label: string;
}) {
  const { tier, account, access, preview, testMode } = member;
  const coins = Object.hasOwn(COIN_PACKS, item);
  const manage = !coins && tier && tier !== "free";
  const variant = "primary";
  if (!tier || (item === "free" && !manage)) {
    return <Link href={account} className={btn[variant] + " w-full"}>{access}</Link>;
  }
  const title = manage ? "Manage membership" : label;
  return (
    <div className="space-y-2 text-center">
      {preview ? (
        <>
          <p className="text-xs font-semibold">Billing is unavailable in this preview.</p>
          <button disabled className={btn[variant] + " w-full"}>{title}</button>
        </>
      ) : (
        <>
          {testMode && <p className="text-xs font-semibold">Stripe test mode. Use test payment details only.</p>}
          {manage ? (
            <form action={openBillingPortal}>
              <CheckoutButton variant={variant} label={title} />
            </form>
          ) : (
            <form action={startCheckout}>
              <input type="hidden" name="item" value={item} />
              <CheckoutButton variant={variant} label={title} />
            </form>
          )}
        </>
      )}
    </div>
  );
}

export function MobileMembership({ member }: { member: Access }) {
  const [view, setView] = useState<keyof typeof plans>(member.tier === "vip" ? "vip" : "deluxe");
  const [sixMonths, setSixMonths] = useState(false);
  const plan = plans[view];
  const item = view === "vip" ? "vip_monthly" : view === "free" ? "free" : sixMonths ? "deluxe_6mo" : "deluxe_monthly";
  const prices: PlanKey[] = view === "vip" ? ["vip_monthly"] : ["deluxe_monthly", "deluxe_6mo"];
  const circle = roundLink;
  const PlanIcon = view === "vip" ? CrownIcon : view === "deluxe" ? LightningIcon : HeartIcon;
  return (
    <section id="membership" className="flex min-h-dvh flex-col gap-4 px-4 sm:px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink md:hidden">
      <header className="flex items-center justify-between">
        <Link href={member.tier ? "/account" : "/"} className={circle} aria-label="Back">
          <CaretLeftIcon size={19} weight="bold" />
        </Link>
        <h1 className={sectionTitle}>Membership</h1>
        <Link href="/refunds" className={circle} aria-label="Billing and refunds"><InfoIcon size={21} /></Link>
      </header>
      <div className="grid grid-cols-3 gap-1 rounded-full border border-white bg-white/90 p-1 shadow-soft" role="group" aria-label="Compare memberships">
        {(Object.keys(plans) as (keyof typeof plans)[]).map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={view === key}
            onClick={() => setView(key)}
            className={"min-h-11 rounded-full text-sm font-extrabold transition " + (view === key ? "bg-blue-gradient text-white shadow-soft" : "text-steel hover:bg-ice")}
          >
            {plans[key].name}
          </button>
        ))}
      </div>
      <BlueBanner className="p-5">
        <p className="flex items-center gap-2 text-[11px] font-extrabold tracking-widest uppercase">
          <PlanIcon size={22} className={view === "vip" ? "text-amber" : "text-white"} weight="fill" /> Blue Date {view === member.tier && "· Current plan"}
        </p>
        <h2 className="my-2 text-[40px] leading-tight font-extrabold tracking-tight">{plan.name}</h2>
        <p className="text-sm leading-relaxed">{plan.caption}</p>
      </BlueBanner>
      <ul className={softPanel + " space-y-3 p-5 text-sm leading-relaxed"}>
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5">
            <CheckCircleIcon size={21} weight="fill" className="shrink-0 text-blue" />
            {feature}
          </li>
        ))}
      </ul>
      {view !== "free" && (
        <fieldset className="divide-y divide-line rounded-[22px] border border-line bg-white px-4 shadow-soft">
          <legend className="sr-only">Billing frequency</legend>
          {prices.map((key) => (
            <label key={key} className="flex min-h-[50px] cursor-pointer items-center justify-between gap-2 text-sm font-bold">
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="billing"
                  checked={key === item}
                  onChange={() => setSixMonths(key === "deluxe_6mo")}
                  className="size-4 accent-blue"
                />
                {key === "deluxe_6mo" ? "6 months" : "Monthly"}
              </span>
              <span className={key === item ? "text-blue" : ""}>
                {PLANS[key].price} / {key === "deluxe_6mo" ? "6 mo" : "mo"}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <p className="text-center text-xs leading-relaxed text-steel">
        {view !== "free" && "Plans renew automatically in USD. Six months are billed in full. Cancel in your account before renewal. "}
        Chat needs Deluxe or VIP on both sides of a match.
      </p>
      <div className="mt-auto">
        <Purchase member={member} item={item} label={item === "free" ? "Join free" : "Continue · " + PLANS[item].price + " " + PLANS[item].period} />
        <Link className="mt-1 flex min-h-11 items-center justify-center gap-2 text-sm font-bold text-blue" href="#coins">
          <Coin small /> Open coin shop
        </Link>
      </div>
    </section>
  );
}

function Coin({ small = false }: { small?: boolean }) {
  return (
    <span aria-hidden className={"grid shrink-0 -rotate-12 place-items-center rounded-full bg-linear-to-br from-[#fff5ba] via-[#ffac12] to-[#ff8100] shadow-[0_7px_14px_-5px_#ac60004f] " + (small ? "size-6 p-[2px]" : "size-[84px] p-[6px]")}>
      <span className="grid size-full place-items-center rounded-full border border-[#ffda6b] bg-linear-to-b from-[#ffc32a] to-[#ff8a00] shadow-[inset_0_2px_3px_#a7542060]">
        <HeartIcon className="size-1/2 text-white" weight="fill" />
      </span>
    </span>
  );
}

export function MobileCoinShop({ member, balance }: { member: Access; balance: number | null }) {
  const [selected, setSelected] = useState<CoinPackKey>("coins_10");
  const current = COIN_PACKS[selected];
  const costs = COIN_ACTIONS.filter((a) => a.key !== "priority_verification");
  return (
    <div className="flex min-h-dvh flex-col gap-4 bg-linear-to-b from-ice to-mist px-4 sm:px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] md:hidden">
      <MemberHeader
        title="Coin shop"
        back={member.tier ? "/account" : "/"}
        backLabel="Back"
        action={<Link href="/refunds" className={roundLink} aria-label="Billing and refunds"><QuestionIcon size={21} /></Link>}
      />
      <BlueBanner className="flex items-center justify-between gap-3 px-6 py-5">
        <div>
          <p className="text-[11px] font-extrabold tracking-widest uppercase">{balance === null ? "Blue Date" : "Your balance"}</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
            {balance === null ? "Coin packs" : balance === 1 ? "1 coin" : balance + " coins"}
          </h2>
        </div>
        <Coin />
      </BlueBanner>
      <fieldset className="space-y-3">
        <legend className={sectionTitle + " mb-2"}>Choose a pack</legend>
        {(Object.keys(COIN_PACKS) as CoinPackKey[]).map((key) => (
          <label key={key} className={"flex min-h-[73px] cursor-pointer items-center gap-3 rounded-[22px] border-2 bg-white px-4 text-sm font-extrabold shadow-soft transition " + (selected === key ? "border-blue" : "border-line")}>
            <span className="scale-150 px-1"><Coin small /></span>
            {COIN_PACKS[key].coins} coins
            <span className="ml-auto">{COIN_PACKS[key].price}</span>
            <input className="size-5 accent-blue" type="radio" name="coinPack" checked={selected === key} onChange={() => setSelected(key)} />
          </label>
        ))}
      </fieldset>
      <section>
        <h3 className={sectionTitle + " mb-2"}>How to use coins</h3>
        <div className={softPanel + " divide-y divide-line px-4"}>
          {([
            ["super_like", "Super like", StarIcon],
            ["boost_30m", "30-minute boost", LightningIcon],
          ] as const).map(([key, title, Icon]) => {
            const cost = costs.find((a) => a.key === key)!.cost;
            return (
              <div className="flex min-h-[60px] items-center gap-3 text-sm font-extrabold" key={key}>
                <span className="grid size-9 place-items-center rounded-full bg-ice text-blue"><Icon size={20} weight="duotone" /></span>
                {key === "boost_30m" && member.tier ? <Link href="/account/boost" className="hover:text-blue">{title}</Link> : title}
                <span className="ml-auto font-semibold">{cost} {cost === 1 ? "coin" : "coins"}</span>
              </div>
            );
          })}
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer py-2 font-bold text-blue">More ways to use coins</summary>
          <p className="my-2 text-sm text-steel">Free members get one visitor reveal per day.</p>
          <ul className="divide-y divide-line">
            {costs.filter((a) => a.key !== "boost_30m" && a.key !== "super_like").map((a) => (
              <li key={a.key} className="flex items-center justify-between gap-4 py-2">
                {a.label} <span className="shrink-0 font-bold">{a.cost} {a.cost === 1 ? "coin" : "coins"}</span>
              </li>
            ))}
          </ul>
        </details>
      </section>
      <p className="text-center text-xs text-steel">One-time purchases in USD. Coins have no cash value.</p>
      <div className="mt-auto">
        <Purchase member={member} item={selected} label={`Continue with ${current.coins} coins · ${current.price}`} />
        <Link href="#membership" className="mt-1 flex min-h-11 items-center justify-center text-sm font-bold text-blue">Compare memberships</Link>
      </div>
    </div>
  );
}
