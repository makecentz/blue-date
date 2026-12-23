import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowClockwiseIcon, CheckCircleIcon, ClockIcon, ShieldCheckIcon, IdentificationCardIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { Logo, btn } from "@/components/ui";
import { getSession, isStaffOwner } from "@/lib/session";

export const metadata = { title: "Application status" };

export default async function PendingPage() {
  const { user, profile, supabase } = await getSession();
  if (!user) redirect("/login");
  if (isStaffOwner(user)) redirect("/admin");
  if (!profile) redirect("/onboarding");
  if (profile.status === "approved") redirect("/home");

  const rejected = profile.status === "rejected" || profile.status === "banned";
  const { data: proof } = profile.works_trade
    ? await supabase
        .from("trade_verifications")
        .select("status")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };
  const needsProof = profile.gender === "man" || !!proof;
  const missingProof = needsProof && !profile.trade_verified && (!proof || proof.status === "rejected");
  const testMode = /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY ?? "");
  const status = rejected ? "Your profile isn’t active" : !profile.id_verified ? "One more step" : "You’re in review";
  const HeroIcon = rejected ? WarningCircleIcon : profile.id_verified ? ClockIcon : ShieldCheckIcon;
  return (
    <div className="min-h-dvh bg-mist px-5 pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8">
      <header className="mx-auto flex max-w-lg items-center justify-between py-3 md:max-w-5xl md:py-6">
        <Logo />
        <form action="/auth/signout" method="post">
          <button className="min-h-11 text-sm font-bold text-blue">Sign out</button>
        </form>
      </header>
      <main className="mx-auto mt-3 grid max-w-lg gap-5 md:my-14 md:max-w-5xl md:grid-cols-[.9fr_1.1fr] md:gap-0 md:overflow-hidden md:rounded-[2rem] md:bg-white md:shadow-card">
        <section className="relative isolate flex flex-col justify-center overflow-hidden rounded-[1.875rem] bg-linear-to-br from-[#4084ff] via-blue to-[#1039ae] p-6 text-white shadow-card md:rounded-none md:p-10 lg:p-12">
          <div aria-hidden className="absolute -top-32 -right-28 -z-10 size-80 rounded-full border-[38px] border-white/10" />
          <div className="mb-4 grid size-14 place-items-center rounded-full border border-white/30 bg-white/20">
            <HeroIcon weight="duotone" size={32} />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-white/85">Application status</p>
          <h1 className="mt-1 text-3xl leading-tight font-extrabold tracking-[-.045em] md:text-4xl">{status}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-white/95">
            {rejected
              ? "If you believe there’s been a mistake, you can request another review."
              : !profile.id_verified
                ? "Finish your identity check to help our team review your application."
                : "You can start meeting people once your required checks and profile review are complete."}
          </p>
        </section>
        <section className="flex flex-col gap-4 md:p-10 lg:p-12">
          {rejected ? (
            <>
              <h2 className="text-xl font-extrabold">Request a review</h2>
              <p className="leading-relaxed text-steel">
                Tell us which decision you’re appealing and what we should consider. Check Support for our reply.
              </p>
              <Link href="/support?topic=Appeal" className={btn.primary}>Open an appeal</Link>
            </>
          ) : (
            <>
              <h2 className="text-xl font-extrabold tracking-tight">Your progress</h2>
              <div className="divide-y divide-line rounded-3xl border border-line bg-white px-4 shadow-soft">
                <Step title="Profile submitted" complete />
                <Step
                  title="Identity check"
                  complete={profile.id_verified}
                  detail={testMode ? "Use Stripe’s simulated check. Keep your real ID private." : "Review your verification options."}
                />
                {needsProof && (
                  <Step
                    title="Trade verification"
                    complete={profile.trade_verified}
                    detail={missingProof ? "Contact support about your trade proof." : "Awaiting review"}
                  />
                )}
                <Step title="Membership review" complete={false} detail="Check back here for your decision." />
              </div>
              {!profile.id_verified && (
                <Link href="/verify" className={btn.primary + " min-h-[54px] w-full bg-linear-to-br from-[#4084ff] via-blue to-[#104ad9]"}>
                  <ShieldCheckIcon size={21} weight="bold" /> Verify my identity
                </Link>
              )}
              <form action="/pending" method="get">
                <button className={(profile.id_verified ? btn.primary : btn.outline) + " min-h-[50px] w-full"}>
                  <ArrowClockwiseIcon size={18} weight="bold" /> Refresh status
                </button>
              </form>
              <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-bold text-blue">
                <Link className="grid min-h-11 place-items-center" href="/support">
                  {missingProof ? "Get help with trade proof" : "Contact support"}
                </Link>
                <Link className="grid min-h-11 place-items-center" href="/pricing">Explore plans</Link>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function Step({ title, complete, detail }: { title: string; complete: boolean; detail?: string }) {
  const Icon = complete ? CheckCircleIcon : title === "Identity check" ? IdentificationCardIcon : ClockIcon;
  return (
    <div className="flex items-center gap-3 py-3.5">
      <span className={"grid size-10 shrink-0 place-items-center rounded-full " + (complete ? "bg-ice text-blue" : "bg-mist text-steel")}>
        <Icon size={22} weight={complete ? "fill" : "duotone"} />
      </span>
      <div>
        <h3 className="text-[15px] font-extrabold">{title}</h3>
        <p className="text-[13px] leading-normal text-steel">{complete ? "Complete" : detail}</p>
      </div>
    </div>
  );
}
