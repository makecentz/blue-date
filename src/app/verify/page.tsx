import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRightIcon, CameraIcon, CaretLeftIcon, IdentificationCardIcon, LockKeyIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react/ssr";
import { getSession, isStaffOwner } from "@/lib/session";
import { btn } from "@/components/ui";
import { AccessCard } from "@/components/auth/AccessFrame";
import s from "@/components/auth/access.module.css";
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
    <AccessCard>
      <div className="flex items-center gap-3">
        <Link href={back} aria-label="Back" className="grid size-11 place-items-center rounded-full border border-line text-blue hover:bg-ice">
          <CaretLeftIcon size={18} weight="bold" />
        </Link>
        <span className={s.eyebrow}>
          <ShieldCheckIcon size={19} weight="duotone" /> Identity check
        </span>
      </div>
      <section>
        <h1 className={s.title}>Verify <span>it’s you</span></h1>
        <p className="mt-3 text-[15px] leading-relaxed text-steel">
          {testMode ? "This site is in test mode and uses a simulated identity check. Keep your real ID and selfie private." : "An identity check helps keep Blue Date an adults-only community."}
        </p>
        {available ? (
          <div className="mt-6 divide-y divide-line border-y border-line">
            {checklist.map(([Icon, title, text]) => (
              <div key={title} className="flex items-center gap-3 py-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ice text-blue"><Icon size={21} weight="duotone" /></span>
                <div><h2 className="text-[15px] font-extrabold">{title}</h2><p className="text-[13px] leading-normal text-steel">{text}</p></div>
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
          <button className={s.primary}>
            Continue to Stripe <ArrowUpRightIcon weight="bold" size={19} />
          </button>
        </form>
      ) : (
        <Link href={back} className={btn.outline + " mt-5 w-full text-center"}>Return to {profile.status === "approved" ? "my account" : "application status"}</Link>
      )}
    </AccessCard>
  );
}
