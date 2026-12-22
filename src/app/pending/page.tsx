import Link from "next/link";
import { redirect } from "next/navigation";
import { HardHatIcon, Logo, btn } from "@/components/ui";
import { getSession } from "@/lib/session";
import { VerifyIdButton } from "@/components/VerifyIdButton";

export const metadata = { title: "Application received" };

export default async function PendingPage() {
  const { user, profile } = await getSession();
  if (!user) redirect("/login");
  if (!profile) redirect("/onboarding");
  if (profile.status === "approved") redirect("/discover");

  const rejected = profile.status === "rejected" || profile.status === "banned";
  return (
    <div className="bg-blue-gradient relative grid min-h-dvh place-items-center overflow-hidden px-5 text-center text-white">
      <div className="pointer-events-none absolute top-1/2 left-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2">
        <span className="ring-pulse absolute inset-0 rounded-full border-2 border-white/30" />
        <span className="ring-pulse-delay absolute inset-0 rounded-full border-2 border-white/30" />
      </div>
      <div className="relative max-w-sm">
        <div className="mb-8 flex justify-center"><Logo light /></div>
        <span className="pop-in mx-auto grid size-24 place-items-center rounded-full bg-white text-blue shadow-card">
          <HardHatIcon className="size-12" />
        </span>
        {rejected ? (
          <>
            <h1 className="mt-6 text-3xl font-extrabold">We couldn&apos;t approve your profile</h1>
            <p className="mt-3 text-white/80">Your application didn&apos;t meet our community standards. If you think this is a mistake, contact support.</p>
          </>
        ) : (
          <>
            <h1 className="mt-6 text-3xl font-extrabold">You&apos;re on the list, {profile.display_name}!</h1>
            <p className="mt-3 text-white/80">
              Our membership team is reviewing your profile{profile.works_trade ? " and trade proof" : ""}. Most reviews finish within 24 hours. We&apos;ll email you when you&apos;re in.
            </p>
            {!profile.id_verified && (
              <div className="mt-8 rounded-3xl bg-white/10 p-5 text-left ring-1 ring-white/20 backdrop-blur">
                <p className="font-extrabold">Complete your required ID check</p>
                <p className="mt-1 text-sm text-white/80">Verify your ID with a photo of your license or ID card and a quick selfie. It takes about 2 minutes.</p>
                <VerifyIdButton variant="white" className="mt-4" />
              </div>
            )}
            <Link href="/pricing" className={`${btn.glass} mt-4`}>See plans while you wait</Link>
          </>
        )}
        <Link className="mt-5 block underline" href="/support">Support and appeals</Link>
        <form action="/auth/signout" method="post" className="mt-4">
          <button className="text-sm font-semibold text-white/70 hover:text-white">Sign out</button>
        </form>
      </div>
    </div>
  );
}
