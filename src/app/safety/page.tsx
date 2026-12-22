import Link from "next/link";
import { ShieldCheckIcon, HandPalmIcon, MapPinIcon, WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { TextPage } from "@/components/TextPage";
import { btn } from "@/components/ui";

export const metadata = { title: "Safety" };

export default function SafetyPage() {
  return (
    <TextPage title="Stay safe">
      <p>
        If a conversation makes you uncomfortable, you can leave it at any time. Use the report button on a profile
        to tell us what happened and block further contact.
      </p>
      <div className="rounded-2xl bg-ice p-5 text-navy">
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
      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Link href="/support?topic=Safety" className={btn.primary}>
          Get safety support
        </Link>
        <Link href="/guidelines" className="font-bold text-blue">
          Read our guidelines
        </Link>
      </div>
    </TextPage>
  );
}
