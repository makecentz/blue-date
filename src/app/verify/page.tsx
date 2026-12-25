import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRightIcon, CameraIcon, CaretLeftIcon, IdentificationCardIcon, LockKeyIcon,
  QuestionIcon, ShieldCheckIcon, SparkleIcon,
} from "@phosphor-icons/react/ssr";
import { getSession, isStaffOwner } from "@/lib/session";
import { btn } from "@/components/ui";
import { startIdVerification } from "./actions";

export const metadata = { title: "Identity check" };

export default async function VerificationPage() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login?next=/verify");
  if (isStaffOwner(user)) redirect("/admin");
  if (!profile) redirect("/onboarding");
  const back = profile.status === "approved" ? "/account" : "/pending";
  if (profile.id_verified || profile.status === "rejected" || profile.status === "banned") redirect(back);

  const testMode = /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY ?? "");
  const available = Boolean(process.env.STRIPE_SECRET_KEY) && (testMode || process.env.VERCEL_ENV !== "preview");
  const checklist = testMode ? [
    [IdentificationCardIcon, "Use test mode", "Choose Stripe’s simulated verification."],
    [CameraIcon, "Skip real photos", "Don’t submit your ID or a real selfie."],
    [LockKeyIcon, "Check your status", "Return to Blue Date after the test."],
  ] as const : [
    [IdentificationCardIcon, "Have a photo ID ready", "Use a valid government-issued ID."],
    [CameraIcon, "Take a selfie", "Choose a well-lit place."],
    [LockKeyIcon, "Keep your ID private", "Other members won’t see your ID."],
  ] as const;
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] md:py-10">
      <div className="flex min-h-[62px] items-center justify-between">
        <Link href={back} aria-label="Back" className="grid size-11 place-items-center rounded-full border border-line bg-white">
          <CaretLeftIcon size={18} weight="bold" />
        </Link>
        <h1 className="text-xl font-extrabold tracking-tight">Identity check</h1>
        <Link href="/support" aria-label="Help" className="grid size-11 place-items-center rounded-full border border-line bg-white">
          <QuestionIcon size={20} />
        </Link>
      </div>
      <section className="my-auto py-4 text-center">
        <div aria-hidden className="relative mx-auto mb-5 grid size-[clamp(9rem,24svh,12.375rem)] place-items-center rounded-full border border-[#c4d9ff] bg-ice">
          <div className="grid size-[80%] place-items-center rounded-full border border-[#c4d9ff] bg-[#d9e8ff]">
            <div className="grid size-[70%] place-items-center rounded-full bg-linear-to-br from-[#4084ff] via-blue to-[#104ad9] text-white shadow-[0_9px_19px_-7px_#124eff7a]">
              <ShieldCheckIcon weight="duotone" className="size-1/2" />
            </div>
          </div>
          <SparkleIcon weight="fill" size={24} className="absolute top-[10%] left-[6%] text-sky" />
          <SparkleIcon weight="fill" size={29} className="absolute right-0 bottom-[14%] text-sky" />
        </div>
        <h2 className="text-[2.0625rem] leading-tight font-extrabold tracking-[-.045em]">Verify it’s you</h2>
        <p className="mx-auto mt-2 max-w-xs text-[15px] leading-relaxed text-steel">
          {testMode ? "This site is in test mode and uses a simulated identity check. Keep your real ID and selfie private." : "An identity check helps keep Blue Date an adults-only community."}
        </p>
        {available ? (
          <div className="mt-6 divide-y divide-line rounded-3xl border border-line bg-white px-4 py-2 text-left shadow-card">
            {checklist.map(([Icon, title, text]) => (
              <div key={title} className="flex items-center gap-3 py-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ice text-blue"><Icon size={21} weight="duotone" /></span>
                <div><h3 className="text-[15px] font-extrabold">{title}</h3><p className="text-[13px] leading-normal text-steel">{text}</p></div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-2xl bg-ice p-4 text-sm text-navy">Identity checks are unavailable here. Return to your profile or contact support for help.</p>
        )}
        <p className="mt-4 text-[13px] text-steel">Identity verification is handled by Stripe.</p>
      </section>
      {available ? (
        <form action={startIdVerification} className="mt-4">
          <button className={btn.primary + " min-h-[54px] w-full bg-linear-to-br from-[#4084ff] via-blue to-[#104ad9]"}>
            Continue to Stripe <ArrowUpRightIcon weight="bold" size={19} />
          </button>
        </form>
      ) : (
        <Link href={back} className={btn.outline}>Return to {profile.status === "approved" ? "my account" : "application status"}</Link>
      )}
    </main>
  );
}
