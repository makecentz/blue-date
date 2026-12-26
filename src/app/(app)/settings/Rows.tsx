import Link from "next/link";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

export function SettingsHeader({ title, icon }: { title: string; icon: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-2">
      <Link href="/settings" aria-label="Back to settings" className="grid size-11 place-items-center rounded-full border border-line bg-white">
        <CaretLeftIcon size={20} weight="bold" />
      </Link>
      <h1 className="text-xl font-extrabold tracking-[-.04em] sm:text-4xl">{title}</h1>
      <div className="grid size-11 place-items-center rounded-full border border-line bg-white">{icon}</div>
    </header>
  );
}

export const list = "divide-y divide-line rounded-[26px] border border-line bg-white px-4 shadow-card sm:px-5";
export function Row({ icon, label, hint, href, children }: {
  icon: ReactNode; label: string; hint?: string; href?: string; children?: ReactNode;
}) {
  const cls = "flex min-h-[64px] items-center gap-3 py-2.5 text-sm font-bold transition-colors";
  const body = <>
    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-ice text-xl text-blue">{icon}</span>
    <span className="min-w-0 grow">{label}{hint && <small className="block truncate font-medium text-steel">{hint}</small>}</span>
    {children}
  </>;
  return href ? (
    <Link href={href} className={cls + " hover:text-blue"}>{body}<CaretRightIcon size={16} className="shrink-0 text-steel" /></Link>
  ) : <div className={cls}>{body}</div>;
}
