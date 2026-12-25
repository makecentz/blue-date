import Link from "next/link";
import { CaretLeftIcon, LightningIcon, QuestionIcon, SparkleIcon } from "@phosphor-icons/react/ssr";
import { Photo } from "@/components/ui";
import { requireMember } from "@/lib/session";
import { nowMs } from "@/lib/plans";
import { BoostPurchase } from "./BoostPurchase";

export const metadata = { title: "Profile boost" };

export default async function BoostPage() {
  const { profile } = await requireMember();
  const active = !!profile.boost_until && Date.parse(profile.boost_until) > nowMs();
  const back = "grid size-11 place-items-center rounded-full bg-[#fff] text-[#1b50d7]";
  return (
    <div className="relative isolate -mt-5 -mx-4 flex min-h-[calc(100dvh-6rem)] max-w-2xl flex-col overflow-hidden bg-[radial-gradient(circle_at_50%_27%,#579cff,#1e5eff_34%,#1038ac_65%,#061b53)] px-5 pt-4 pb-8 text-white sm:mx-auto sm:mt-0 sm:min-h-[730px] sm:rounded-[32px] sm:shadow-card">
      <header className="flex items-center justify-between">
        <Link href="/account" aria-label="Back to my profile" className={back}><CaretLeftIcon weight="bold" size={20} /></Link>
        <h1 className="text-xl font-extrabold tracking-tight">Boost</h1>
        <Link href="/pricing#coins" aria-label="Learn about coins" className={back}><QuestionIcon size={21} /></Link>
      </header>
      <div className="relative grid h-[clamp(210px,29dvh,290px)] place-items-center">
        {[172,212,260,320,398].map((size) => (
          <i aria-hidden key={size} className="pointer-events-none absolute -z-10 rounded-full border border-white/25" style={{width: size, height: size}} />
        ))}
        <SparkleIcon aria-hidden className="absolute top-[16%] left-[17%] text-cyan-100" size={26} weight="fill" />
        <SparkleIcon aria-hidden className="absolute top-[68%] left-[80%] text-cyan-100" size={19} weight="fill" />
        <SparkleIcon aria-hidden className="absolute top-[9%] left-[66%] text-cyan-100" size={16} weight="fill" />
        <div className="relative">
          <Photo src={profile.photos[0]} name={profile.display_name} className="size-36 rotate-6 rounded-full border-4 border-white shadow-xl ring-4 ring-blue-600" />
          <span className="absolute -right-1 -bottom-2 grid size-14 place-items-center rounded-full bg-[#fff] text-[#1e5eff] shadow-xl">
            <LightningIcon size={31} weight="fill" />
          </span>
        </div>
      </div>
      <h2 className="text-center text-[32px] leading-tight font-extrabold tracking-tight">Get seen nearby</h2>
      <p className="mx-auto mt-3 mb-6 max-w-sm text-center text-[15px] leading-relaxed text-blue-100">
        {active ? "Your profile is boosted. Add 30 minutes to your current boost." : "Show your profile to more people in your area for the next 30 minutes."}
      </p>
      <BoostPurchase coins={profile.coins} />
    </div>
  );
}
