import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowClockwiseIcon, ArrowRightIcon, BriefcaseIcon, CheckCircleIcon, ClockIcon, HourglassMediumIcon, ImagesIcon, ShieldCheckIcon, SparkleIcon, UserCircleIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { Logo, btn } from "@/components/ui";
import { getSession } from "@/lib/session";


export const metadata = { title: "Application status" };

export default async function PendingPage() {
  const { user, profile, supabase } = await getSession();
  if (!user) redirect("/login");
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
  // Proof is optional, so only show the trade step once there is something to report.
  const showTrade = profile.trade_verified || !!proof;
  const declinedProof = !profile.trade_verified && proof?.status === "rejected";
  const BannerIcon = rejected ? WarningCircleIcon : HourglassMediumIcon;
  return (
    <div className="min-h-dvh bg-mist px-5 pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8">
      <header className="mx-auto flex min-h-[67px] max-w-5xl items-center justify-between md:py-6">
        <Logo />
        <div className="flex items-center gap-4 text-sm font-bold text-blue">
          <Link href="/support" className="py-3">Help</Link>
          <form action="/auth/signout" method="post">
            <button className="min-h-11 text-steel">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto mt-[clamp(1.125rem,5svh,2.625rem)] grid max-w-md gap-6 md:mt-[10vh] md:max-w-5xl md:grid-cols-2 md:gap-10">
        <section>
          <div className="relative isolate flex min-h-[183px] flex-col items-start justify-center gap-4 overflow-hidden rounded-[25px] bg-[radial-gradient(80%_155%_at_85%_10%,#338aff,transparent_70%),linear-gradient(138deg,#255fff_10%,#1039c0_75%,#09255b_120%)] p-6 text-white shadow-[0_14px_25px_-13px_#1c58e78c] md:min-h-64 md:p-9">
            <div aria-hidden className="absolute top-[43%] left-[83%] -z-10 size-32 -translate-1/2 rounded-full border border-white/25 shadow-[0_0_85px_25px_#6bdcff80]">
              {[170, 216, 264, 316].map((width) => <span key={width} className="absolute top-1/2 left-1/2 aspect-square -translate-1/2 rounded-full border border-white/20" style={{ width }} />)}
            </div>
            <SparkleIcon size={21} weight="fill" className="absolute top-5 right-7 text-cyan-100" />
            <BannerIcon weight="duotone" size={38} />
            <h1 className="max-w-xs text-[2.0625rem] leading-[1.1] font-extrabold tracking-[-.045em] text-balance md:text-[2.625rem]">
              {rejected ? "Your profile isn’t active" : "We’re reviewing your profile"}
            </h1>
          </div>
          <p className="mt-6 text-[15px] leading-relaxed text-steel [overflow-wrap:anywhere]">
            {rejected
              ? "Our team decided against approving your profile. If you believe there’s been a mistake, you can request another review."
              : "Thanks, " + profile.display_name + ". You can start meeting people once your checks and profile review are complete."}
          </p>
        </section>
        {rejected ? (
          <section className="space-y-5 rounded-3xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-xl font-extrabold">Request a review</h2>
            <p className="leading-relaxed text-steel">Tell us which decision you’re appealing and what we should consider. Check Support for our reply.</p>
            <Link href="/support?topic=Appeal" className={btn.primary}>Open an appeal</Link>
          </section>
        ) : (
          <section aria-label="Application progress">
            <div className="divide-y divide-line rounded-3xl border border-line bg-white px-4 py-3 shadow-card">
              <Step icon={UserCircleIcon} title="Profile submitted" complete />
              <Step
                icon={ShieldCheckIcon}
                title={profile.id_verified ? "Identity verified" : "Identity check"}
                complete={profile.id_verified}
                detail="Complete your check with Stripe."
              />
              {showTrade && (
                <Step
                  icon={BriefcaseIcon}
                  title="Trade verification"
                  complete={profile.trade_verified}
                  detail={declinedProof ? "We couldn’t accept your proof. Contact support for help." : "Awaiting review"}
                />
              )}
              <Step icon={ImagesIcon} title="Profile & photo review" complete={false} detail="In progress" />
            </div>
            <div className="mt-3 flex flex-col gap-3">
              {declinedProof && <Link href="/support" className="text-center text-sm font-bold text-blue">Get help with trade proof</Link>}
              <details className="group">
                <summary className="grid min-h-11 cursor-pointer list-none place-items-center text-sm font-extrabold text-blue [&::-webkit-details-marker]:hidden">
                  What happens next?
                </summary>
                <p className="rounded-2xl bg-ice p-4 text-sm leading-relaxed text-navy">
                  Our team reviews your application before you appear in Discover. You can return here to check your status or{" "}
                  <Link href="/pricing" className="font-bold underline">explore plans</Link> while you wait.
                </p>
              </details>
              {!profile.id_verified && (
                <Link href="/verify" className={btn.primary + " min-h-[54px] bg-linear-to-br from-[#4084ff] via-blue to-[#104ad9]"}>
                  Verify my ID <ArrowRightIcon size={19} weight="bold" />
                </Link>
              )}
              <form method="get" action="/pending">
                <button className={btn.white + " min-h-[54px] w-full border border-line text-ink!"}>
                  Check status <ArrowClockwiseIcon size={19} weight="bold" />
                </button>
              </form>
            </div>
          </section>
        )}
      </main>
      <p className="mt-8 text-center">
        <Link href="/delete-account" className="inline-flex min-h-11 items-center text-sm font-bold text-steel">Delete my account</Link>
      </p>
    </div>
  );
}

function Step({ icon: Icon, title, complete, detail }: {
  icon: typeof ShieldCheckIcon;
  title: string;
  complete: boolean;
  detail?: string;
}) {
  return (
    <div className="flex min-h-16 items-center gap-3 py-2">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ice text-blue">
        <Icon size={21} weight="duotone" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] font-extrabold">{title}</h3>
        {!complete && detail && <p className="text-[13px] text-steel">{detail}</p>}
      </div>
      {complete ? <CheckCircleIcon aria-label="Complete" size={23} weight="fill" className="text-blue" /> : <ClockIcon aria-label="Pending" size={23} weight="bold" className="text-blue" />}
    </div>
  );
}
