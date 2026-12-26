import Link from "next/link";
import type { ReactNode } from "react";
import { CaretLeftIcon, SparkleIcon } from "@phosphor-icons/react/ssr";

export const roundLink = "member-action inline-grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white text-ink hover:bg-ice";
export const primaryLink = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-linear-to-br from-[#4084ff] via-[#1e5eff] to-[#104ad9] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_9px_19px_-7px_#124eff7a] hover:brightness-110";
export const softPanel = "rounded-[26px] border border-line bg-white shadow-card";
export const sectionTitle = "text-xl font-extrabold tracking-tight";

export function MemberHeader({
  title, action, back = "/account", backLabel = "Back to my profile",
}: {
  title: string;
  action?: ReactNode;
  back?: string;
  backLabel?: string;
}) {
  return (
    <header className="relative flex min-h-12 items-center justify-between gap-2 lg:justify-start lg:gap-4">
      <Link className={roundLink} href={back} aria-label={backLabel}>
        <CaretLeftIcon size={19} weight="bold" />
      </Link>
      <h1 className="text-xl font-extrabold tracking-[-.04em] lg:text-4xl">{title}</h1>
      <div className="flex min-w-11 justify-end lg:ml-auto">{action}</div>
    </header>
  );
}

export function BlueBanner({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={"blue-orbits relative isolate overflow-hidden rounded-[25px] " + className}>
      <SparkleIcon className="absolute top-[9%] right-[7%] -z-10 text-cyan-100" weight="fill" size={16} aria-hidden />
      {children}
    </div>
  );
}
