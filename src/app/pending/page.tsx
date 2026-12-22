import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircleIcon, ClockIcon, IdentificationCardIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { Logo, btn } from "@/components/ui";
import { getSession } from "@/lib/session";
import { VerifyIdButton } from "@/components/VerifyIdButton";

export const metadata = { title: "Application status" };

export default async function PendingPage() {
  const { user, profile, supabase } = await getSession();
  if (!user) redirect("/login");
  if (!profile) redirect("/onboarding");
  if (profile.status === "approved") redirect("/discover");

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
  return (
    <div className="min-h-dvh bg-mist px-4 sm:px-6">
      <header className="mx-auto flex max-w-5xl items-center justify-between py-6">
        <Logo />
        <form action="/auth/signout" method="post">
          <button className="text-sm font-bold text-blue">Sign out</button>
        </form>
      </header>
      <main className="mx-auto my-6 grid max-w-5xl items-stretch overflow-hidden rounded-[2rem] border border-line bg-white shadow-soft md:my-14 md:grid-cols-[.85fr_1.15fr]">
        <section className="bg-navy p-7 text-white sm:p-10 lg:p-12">
          <p className="text-sm font-bold text-sky">Application status</p>
          <h1 className="mt-4 break-words text-3xl font-extrabold tracking-tight sm:text-4xl">
            {rejected ? "Your profile isn’t active" : "Thanks for applying, " + profile.display_name + "!"}
          </h1>
          <p className="mt-5 leading-relaxed text-white/85">
            {rejected
              ? "Our team decided against approving your profile. If you believe there’s been a mistake, you can request another review."
              : "You can start meeting people once your required checks and profile review are complete."}
          </p>
          {!rejected && (
            <Link href="/pricing" className="mt-7 inline-block text-sm font-bold underline underline-offset-4">
              Explore plans while you wait
            </Link>
          )}
        </section>
        <section className="space-y-5 p-7 sm:p-10 lg:p-12">
          {rejected ? (
            <>
              <WarningCircleIcon weight="duotone" size={42} className="text-blue" />
              <h2 className="text-xl font-extrabold">Request a review</h2>
              <p className="leading-relaxed text-steel">
                Tell us which decision you’re appealing and what we should consider. Check Support for our reply.
              </p>
              <Link href="/support?topic=Appeal" className={btn.primary}>
                Open an appeal
              </Link>
            </>
          ) : (
            <>
              <h2 className="text-xl font-extrabold">Your progress</h2>
              <Step title="Profile submitted" complete />
              <Step
                title="Identity check"
                complete={profile.id_verified}
                detail="Verify your photo ID and selfie with Stripe."
              />
              {needsProof && (
                <Step
                  title="Trade verification"
                  complete={profile.trade_verified}
                  detail={missingProof ? "Contact support about your trade proof." : "Awaiting review"}
                />
              )}
              <Step title="Membership review" complete={false} detail="Check back here for your decision." />
              {!profile.id_verified && (
                <>
                  {testMode && (
                    <p className="rounded-2xl bg-ice p-4 text-sm font-semibold text-navy">
                      Test mode is active. Use Stripe’s simulated verification flow and keep your real ID private.
                    </p>
                  )}
                  <VerifyIdButton />
                </>
              )}
              <Link className="inline-block text-sm font-bold text-blue" href="/support">
                {missingProof ? "Get help with trade proof" : "Contact support"}
              </Link>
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
    <div className="flex items-start gap-3">
      <Icon className={complete ? "text-blue" : "text-steel"} size={24} weight={complete ? "fill" : "regular"} />
      <div>
        <h3 className="text-sm font-bold">{title}</h3>
        <p className="mt-1 text-sm text-steel">{complete ? "Complete" : detail}</p>
      </div>
    </div>
  );
}
