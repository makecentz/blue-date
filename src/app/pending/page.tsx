import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowClockwiseIcon, ArrowRightIcon, BriefcaseIcon, CheckCircleIcon, ClockIcon, HourglassMediumIcon, ImagesIcon, ShieldCheckIcon, UserCircleIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { btn } from "@/components/ui";
import Image from "next/image";
import heart from "@/components/home/glass-heart.png";
import { AccessFrame } from "@/components/auth/AccessFrame";
import s from "@/components/auth/access.module.css";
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
    <AccessFrame signOut>
      <main className="mx-auto my-auto grid w-full max-w-xl items-start gap-8 py-9 md:max-w-5xl md:grid-cols-[.88fr_1.12fr] md:gap-10 md:py-16 lg:gap-16">
        <section className="md:pt-10">
          <span className={s.eyebrow}>
            <BannerIcon weight="duotone" size={19} /> Application status
          </span>
          <h1 className={s.title}>
            {rejected ? "Your profile isn’t active" : <>We’re reviewing <span>your profile.</span></>}
          </h1>
          <p className="mt-6 text-[15px] leading-relaxed text-steel [overflow-wrap:anywhere]">
            {rejected
              ? "Our team decided against approving your profile. If you believe there’s been a mistake, you can request another review."
              : "Thanks, " + profile.display_name + ". You can start meeting people once your checks and profile review are complete."}
          </p>
        </section>
        {rejected ? (
          <section className={s.panel + " space-y-5"}>
            <h2 className="text-xl font-extrabold">Request a review</h2>
            <p className="leading-relaxed text-steel">Tell us which decision you’re appealing and what we should consider. Check Support for our reply.</p>
            <Link href="/support?topic=Appeal" className={s.primary}>Open an appeal</Link>
          </section>
        ) : (
          <section aria-label="Application progress" className={s.panel}>
            <Image src={heart} alt="" sizes="84px" className={s.corner + " hidden md:block"} />
            <h2 className="text-xl font-extrabold tracking-tight">Application progress</h2>
            <div className="mt-4 divide-y divide-line border-b border-line pb-2">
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
                <Link href="/verify" className={s.primary}>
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
      <p className="text-center">
        <Link href="/delete-account" className="inline-flex min-h-11 items-center text-sm font-bold text-steel">Delete my account</Link>
      </p>
    </AccessFrame>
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
