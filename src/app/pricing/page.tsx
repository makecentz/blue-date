import Link from "next/link";
import {
  ArrowDownIcon,
  ChatCircleDotsIcon,
  CrownIcon,
  HeartIcon,
  LightningIcon,
  LockKeyIcon,
} from "@phosphor-icons/react/ssr";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { CheckIcon, CoinIcon, btn } from "@/components/ui";
import {
  COIN_ACTIONS,
  COIN_PACKS,
  DELUXE_FEATURES,
  FREE_FEATURES,
  PLANS,
  VIP_FEATURES,
  type PlanKey,
  type CoinPackKey,
} from "@/lib/plans";
import { getSession } from "@/lib/session";
import { MobileCoinShop, MobileMembership } from "./MobileStore";
import { ManageMembership, Price, PurchaseButton, WebOnly, type StoreMember } from "./Store";
import { storeMember } from "@/lib/play-server";

export const metadata = { title: "Plans and coins" };

const preview = process.env.NODE_ENV === "development" &&
  (!process.env.STRIPE_SECRET_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY);

function Buy({
  store,
  item,
  label,
  variant = "primary",
}: {
  store: StoreMember;
  item: PlanKey | CoinPackKey;
  label: React.ReactNode;
  variant?: keyof typeof btn;
}) {
  if (preview) return <button disabled className={btn[variant] + " w-full !px-3"}>{label}</button>;
  return <PurchaseButton store={store} item={item} variant={variant} label={label} />;
}

export default async function PricingPage() {
  const session = process.env.NEXT_PUBLIC_SUPABASE_URL ? await getSession() : null;
  const store = await storeMember(session);
  const profile = session?.profile;
  const approved = profile?.status === "approved";
  const subscribed = approved && profile.tier !== "free";
  const testMode = /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY ?? "");
  const account = !session?.user
    ? "/login?next=/pricing"
    : !profile
      ? "/onboarding"
      : !approved
        ? "/pending"
        : "/account";
  const access = !session?.user
    ? "Join free"
    : !profile
      ? "Finish signing up"
      : !approved
        ? "Check application"
        : "My account";
  const prerequisite = session?.user && !approved;
  const member = { store, account, access, testMode, preview, tier: approved ? profile.tier : null };
  const plans = [
    {
      name: "Free",
      Icon: HeartIcon,
      item: null,
      period: "",
      caption: "Browse and match",
      features: FREE_FEATURES,
    },
    {
      Icon: LightningIcon,
      ...PLANS.deluxe_monthly,
      item: "deluxe_monthly" as const,
      caption: "Chat and explore with fewer limits",
      features: DELUXE_FEATURES,
    },
    { Icon: CrownIcon, ...PLANS.vip_monthly, item: "vip_monthly" as const, caption: "Browse privately", features: VIP_FEATURES },
  ];
  return (
    <div className="min-h-dvh bg-mist">
      <div className="hidden border-b border-line bg-white md:block">
        <SiteHeader />
      </div>
      <main className="mx-auto max-w-6xl md:px-6 md:py-10 lg:py-16">
        <MobileMembership member={member} />
        <div className="hidden md:block">
          <header className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="mb-3 flex items-center gap-2 text-sm font-bold text-blue">
                <ChatCircleDotsIcon weight="fill" size={21} /> Members chat with members
              </p>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Choose your plan</h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-steel">
                Start free. Upgrade to chat, see who’s interested, refine your search or browse privately. Both people in a match need Deluxe or VIP to chat.
              </p>
            </div>
            <Link href="#coins" className={btn.ghost + " gap-2 !px-1"}>
              See coin packs <ArrowDownIcon size={18} />
            </Link>
          </header>
          {preview && (
            <p role="status" className="mt-5 rounded-2xl bg-ice px-4 py-3 text-sm font-semibold text-navy">
              Billing is unavailable in this preview.
            </p>
          )}
          {testMode && !preview && (
            <WebOnly>
              <p role="status" className="mt-5 rounded-2xl bg-ice px-4 py-3 text-sm font-semibold text-navy">
                Stripe test mode is active. Use test payment details only.
              </p>
            </WebOnly>
          )}
          {prerequisite && (
            <p className="mt-4 text-sm font-semibold text-navy">
              Purchases are available after your application is approved.{" "}
              <Link href={account} className="text-blue">
                {access}
              </Link>
            </p>
          )}
          <section aria-label="Memberships" className="mt-8 grid gap-5 md:grid-cols-3">
            {plans.map(({ name, Icon, item, period, features, caption }) => {
              const accent = name === "Deluxe";
              const current = approved && name.toLowerCase() === profile.tier;
              return (
                <article
                  key={name}
                  className={
                    "flex min-w-0 flex-col rounded-3xl border p-6 md:p-4 lg:p-7 " +
                    (accent ? "border-navy bg-navy text-white shadow-card" : "border-line bg-white")
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-xl font-extrabold">
                      <Icon
                        weight="fill"
                        size={24}
                        className={name === "VIP" ? "text-amber" : accent ? "text-sky" : "text-blue"}
                      />{" "}
                      {name}
                    </h2>
                    {current && (
                      <span
                        className={
                          "rounded-full px-3 py-1 text-xs font-bold " + (accent ? "bg-white/15" : "bg-ice text-navy")
                        }
                      >
                        Current plan
                      </span>
                    )}
                  </div>
                  <p className={"mt-2 text-sm " + (accent ? "text-white/80" : "text-steel")}>{caption}</p>
                  <p className="my-6 flex flex-wrap items-baseline gap-2">
                    <span className="text-4xl font-extrabold tracking-tight">{item ? <Price item={item} /> : "$0"}</span>
                    <span className="text-sm">{period}</span>
                  </p>
                  <ul
                    className={
                      "flex-1 space-y-3 border-t pt-5 text-sm leading-relaxed " +
                      (accent ? "border-white/20" : "border-line")
                    }
                  >
                    {features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <CheckIcon className={"mt-1 size-4 shrink-0 " + (accent ? "text-sky" : "text-blue")} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-7 space-y-3">
                    {name === "Free" || prerequisite ? (
                      <Link className={(accent ? btn.white : btn.outline) + " w-full !px-3"} href={account}>
                        {access}
                      </Link>
                    ) : subscribed ? (
                      <fieldset disabled={preview}>
                        <ManageMembership store={store} variant={accent ? "white" : "primary"} label="Manage membership" />
                      </fieldset>
                    ) : accent ? (
                      <>
                        <Buy store={store} item="deluxe_monthly" label="Get Deluxe monthly" variant="white" />
                        <Buy
                          store={store}
                          item="deluxe_6mo"
                          label={<><Price item="deluxe_6mo" /> {PLANS.deluxe_6mo.period}</>}
                          variant="glass"
                        />
                      </>
                    ) : (
                      <Buy store={store} item="vip_monthly" label="Get VIP monthly" />
                    )}
                  </div>
                </article>
              );
            })}
          </section>
          <div className="mt-6 flex items-start gap-3 text-sm leading-relaxed text-steel">
            <LockKeyIcon size={19} className="mt-0.5 shrink-0" />
            <p>
              Subscriptions renew automatically. The six-month Deluxe plan is billed in full every six
              months. Cancel through your account before renewal.{" "}
              <Link className="font-semibold text-blue underline" href="/refunds">
                Billing and refunds
              </Link>
            </p>
          </div>
        </div>
        <section id="coins" className="md:mt-14 md:scroll-mt-8 md:border-t md:border-line md:pt-10">
          <MobileCoinShop member={member} balance={approved ? profile.coins : null} />
          <div className="hidden md:block">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-extrabold tracking-tight">Coin packs</h2>
                <p className="mt-2 text-steel">
                  One-time purchases for individual extras. Coins have no cash value.
                </p>
              </div>
              {approved && (
                <Link href="/account" className="flex items-center gap-2 font-bold">
                  <CoinIcon /> Your balance · {profile.coins}
                </Link>
              )}
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {(Object.keys(COIN_PACKS) as CoinPackKey[]).map((k, i) => {
                const p = COIN_PACKS[k];
                return (
                  <article
                    key={k}
                    className="flex flex-col justify-between gap-5 rounded-3xl border border-line bg-white p-5 lg:p-6"
                  >
                    <div>
                      <h3 className="flex flex-wrap items-center gap-2 text-xl font-extrabold">
                        <CoinIcon className="size-7" /> {p.coins} coins
                      </h3>
                      <p className="mt-2 text-sm text-steel">
                        <Price item={k} /> <WebOnly>· About {p.perCoin} each</WebOnly>
                      </p>
                    </div>
                    {prerequisite ? (
                      <Link href={account} className={btn.outline + " !px-2"}>
                        {access}
                      </Link>
                    ) : (
                      <Buy store={store} item={k} label={<>Buy for <Price item={k} /></>} variant={i === 2 ? "primary" : "outline"} />
                    )}
                  </article>
                );
              })}
            </div>
            <div className="mt-6 grid items-start gap-6 rounded-3xl border border-line bg-white p-6 lg:grid-cols-[1fr_2fr] lg:p-8">
              <div>
                <h3 className="text-xl font-extrabold">Using your coins</h3>
                <p className="mt-2 text-sm leading-relaxed text-steel">
                  On the free plan you can reveal one profile visitor each day. Extra reveals cost one coin each.
                </p>
              </div>
              <ul className="divide-y divide-line">
                {COIN_ACTIONS.filter((a) => String(a.key) !== "priority_verification").map((a) => (
                  <li key={a.key} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span>{a.label}</span>
                    <span className="flex shrink-0 items-center gap-2 font-bold">
                      <CoinIcon className="size-4" />
                      {a.cost}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
        <p className="px-5 pb-8 text-center text-sm md:mt-8 md:p-0 md:text-left">
          Need help with a purchase?{" "}
          <Link className="font-bold text-blue" href="/support?topic=Refund">
            Contact support
          </Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
