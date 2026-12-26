import Link from "next/link";
import Image from "next/image";
import ideas from "../(app)/home/date-ideas.png";
import { CarIcon, UsersIcon, FlagIcon, ProhibitIcon, CaretRightIcon, ShieldCheckIcon, HandPalmIcon, MapPinIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { TextPage } from "@/components/TextPage";
import { IPhoneButton } from "@/components/IPhone";
import { btn } from "@/components/ui";

export const metadata = { title: "Safety" };

export default function SafetyPage() {
  return (
    <TextPage title="Stay safe">
      <div className="relative isolate aspect-[1.8] w-full max-w-full min-w-0 max-h-72 min-h-44 overflow-hidden rounded-[22px] bg-navy text-white sm:rounded-[26px]">
        <Image alt="" src={ideas} loading="eager" sizes="(min-width: 768px) 1440px, 200vw" className="absolute top-1/2 left-0 -z-10 w-[202%] max-w-none -translate-y-[75%]" />
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#03183b] via-[#03183b91] to-transparent px-5 pt-16 pb-5 sm:px-7 sm:pb-6">
          <p className="text-[11px] font-bold tracking-[0.15em] uppercase">First dates</p>
          <p className="mt-1 text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl">Meet in a public place</p>
        </div>
      </div>
      <h2>Before you meet</h2>
      <div className="divide-y divide-line rounded-3xl border border-line bg-white px-4">
        {([
          [UsersIcon, "Tell a friend", "Share your plans with someone you trust."],
          [CarIcon, "Plan your own ride", "Keep your home address private."],
          [HandPalmIcon, "Trust your instincts", "It’s okay to leave at any time."],
        ] as const).map(([Icon, label, detail]) => (
          <div key={label} className="flex items-center gap-4 py-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-ice text-blue"><Icon size={23} weight="duotone" /></span>
            <div><p className="text-[15px] font-extrabold text-ink">{label}</p><p className="text-sm leading-relaxed text-steel">{detail}</p></div>
          </div>
        ))}
      </div>
      <h2>Get help</h2>
      <div className="divide-y divide-line rounded-3xl border border-line bg-white px-4">
        <Link className="flex min-h-16 items-center gap-3 text-sm font-bold" href="/support?topic=Safety#new">
          <FlagIcon size={21} className="text-blue" /> Report a safety concern <CaretRightIcon className="ml-auto" />
        </Link>
        <details className="group">
          <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 text-sm font-bold">
            <ProhibitIcon size={21} className="text-blue" /> Block a member <CaretRightIcon className="ml-auto transition-transform group-open:rotate-90" />
          </summary>
          <p>
            If a conversation makes you uncomfortable, you can leave it at any time. Use the report button on a profile
            to tell us what happened and block further contact.
          </p>
          <Link className="my-4 block text-sm font-bold text-blue" href="/settings#blocked">Manage blocked profiles</Link>
        </details>
      </div>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-navy">
        <p className="flex items-center gap-2 font-bold">
          <WarningCircleIcon size={22} /> Immediate danger
        </p>
        <p className="mt-2 text-sm">
          In the US, call{" "}
          <a href="tel:911" className="font-bold underline">
            911
          </a>{" "}
          in an emergency. Support requests are reviewed separately and can take time.
        </p>
      </div>
      <h2 className="flex items-center gap-3">
        <ShieldCheckIcon size={24} className="shrink-0 text-blue" /> Before you connect
      </h2>
      <p>
        Our membership team reviews applications. Verification badges show which checks a member has passed. Anyone
        can misrepresent their intentions, even after verification.
      </p>
      <ul>
        <li>Keep your exact address, workplace and routine private. Profile photos have public links.</li>
        <li>Use in-app chat until you feel comfortable sharing contact details.</li>
        <li>Ask permission before sharing photos. Anyone who receives a file can save a copy.</li>
      </ul>
      <h2 className="flex items-center gap-3">
        <HandPalmIcon size={24} className="shrink-0 text-blue" /> If someone asks for money
      </h2>
      <p>
        Never send money, gift cards or cryptocurrency to someone you met online. Requests to cover an emergency,
        pay for travel or invest together can be signs of a scam.
      </p>
      <p>
        End the conversation and report the profile. If you’ve already paid, contact your payment provider
        promptly.{" "}
        <a
          href="https://consumer.ftc.gov/articles/what-know-about-romance-scams"
          className="font-semibold text-blue underline"
        >
          Read the FTC’s romance scam guidance
        </a>
        .
      </p>
      <h2 className="flex items-center gap-3">
        <MapPinIcon size={24} className="shrink-0 text-blue" /> Before meeting in person
      </h2>
      <p>
        Arrange to meet in a busy public place. Tell someone you trust where you’ll be, make a check-in plan and
        arrange your own way home.
      </p>
      <IPhoneButton opens="checkIn" className={btn.outline}>Set a date check-in</IPhoneButton>
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Link href="/support?topic=Safety#new" className={btn.primary}>
          Get safety support
        </Link>
        <Link href="/guidelines" className="font-bold text-blue">
          Read our guidelines
        </Link>
      </div>
    </TextPage>
  );
}
