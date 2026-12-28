import Link from "next/link";
import { ArrowRightIcon, ShieldCheckIcon } from "@phosphor-icons/react/ssr";
import { AccessCard } from "@/components/auth/AccessFrame";
import s from "@/components/auth/access.module.css";

export const metadata = { title: "ID check submitted" };

export default function VerifyDone() {
  return (
    <AccessCard>
      <span className={s.eyebrow}><ShieldCheckIcon weight="duotone" size={19} /> Identity check</span>
      <h1 className={s.title}>Thanks! Your ID check <span>is in.</span></h1>
      <p className="mt-4 leading-relaxed text-steel">Most checks finish in a few minutes. Your ID Verified badge shows up as soon as it passes.</p>
      <Link href="/pending" className={s.primary + " mt-7"}>Continue <ArrowRightIcon weight="bold" /></Link>
    </AccessCard>
  );
}
