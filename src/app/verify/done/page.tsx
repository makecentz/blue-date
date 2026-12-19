import Link from "next/link";
import { ShieldIcon, btn } from "@/components/ui";

export const metadata = { title: "ID check submitted" };

export default function VerifyDone() {
  return (
    <div className="bg-blue-gradient grid min-h-dvh place-items-center px-5 text-center text-white">
      <div className="max-w-sm">
        <span className="pop-in mx-auto grid size-24 place-items-center rounded-full bg-white text-blue shadow-card"><ShieldIcon className="size-12" /></span>
        <h1 className="mt-6 text-3xl font-extrabold">Thanks! Your ID check is in.</h1>
        <p className="mt-3 text-white/80">Most checks finish in a few minutes. Your ID Verified badge shows up as soon as it passes.</p>
        <Link href="/pending" className={`${btn.white} mt-8`}>Continue</Link>
      </div>
    </div>
  );
}
