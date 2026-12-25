import Link from "next/link";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

export function SettingsHeader({ title, icon }: { title: string; icon: ReactNode }) {
  return (
    <header className="flex items-center justify-between gap-2">
      <Link href="/settings" aria-label="Back to settings" className="grid size-11 place-items-center rounded-full border border-line bg-white">
        <CaretLeftIcon size={20} weight="bold" />
      </Link>
      <h1 className="text-xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
      <div className="grid size-11 place-items-center rounded-full border border-line bg-white">{icon}</div>
    </header>
  );
}

export const list = "divide-y divide-line rounded-3xl border border-line bg-white px-3 shadow-[0_7px_15px_-10px_#16479730]";
export function Row({ icon, label, hint, href, children }: {
  icon: ReactNode; label: string; hint?: string; href?: string; children?: ReactNode;
}) {
  const cls = "flex min-h-[58px] items-center gap-3 py-2 text-sm font-bold";
  const body = <>
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ice text-xl text-blue">{icon}</span>
    <span className="min-w-0 grow">{label}{hint && <small className="block truncate font-medium text-steel">{hint}</small>}</span>
    {children}
  </>;
  return href ? (
    <Link href={href} className={cls + " hover:text-blue"}>{body}<CaretRightIcon size={16} className="shrink-0 text-steel" /></Link>
  ) : <div className={cls}>{body}</div>;
}
