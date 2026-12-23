"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon, CaretDownIcon, LockKeyIcon, ReceiptIcon, ScrollIcon, ShieldCheckIcon } from "@phosphor-icons/react";

const documents = {
  terms: [ScrollIcon, "Membership basics", "Read community guidelines", "/guidelines"],
  guidelines: [ShieldCheckIcon, "Community standards", "Read the terms of service", "/terms"],
  privacy: [LockKeyIcon, "Your information", "Privacy settings", "/settings#privacy"],
  refunds: [ReceiptIcon, "Billing help", "Request a refund", "/support?topic=Refund"],
} as const;

export function PolicyReader({ page, children }: { page: keyof typeof documents; children: ReactNode }) {
  const [Icon, heading, action, url] = documents[page];
  const body = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const list = body.current;
    if (!list) return;
    const sync = () => setExpanded(!list.querySelector("details:not([open])"));
    list.addEventListener("toggle", sync, true);
    return () => list.removeEventListener("toggle", sync, true);
  }, []);
  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="bg-blue-gradient grid size-14 shrink-0 place-items-center rounded-full text-white shadow-card"><Icon size={26} /></span>
        <div>
          <p className="text-[11px] font-extrabold tracking-widest text-blue uppercase">Blue Date / Web beta</p>
          <p className="text-xs text-steel">Draft for review · December 22, 2026</p>
        </div>
      </div>
      <h2 className="my-3 tracking-tight">{heading}</h2>
      <div ref={body} className="space-y-3">
        {children}
      </div>
      <div className="mt-5 flex flex-col items-center gap-4 text-center text-sm font-bold">
        <Link href={url} className="inline-flex items-center gap-2 py-2 text-blue">{action} <ArrowRightIcon size={16} /></Link>
        <button aria-expanded={expanded} className="min-h-12 w-full rounded-full border border-line bg-white text-navy" onClick={() => {
          for (const section of body.current?.querySelectorAll("details") ?? []) section.open = !expanded;
          body.current?.scrollIntoView({ block: "start" });
        }}>{expanded ? "Collapse sections" : "Read all sections"}</button>
      </div>
    </div>
  );
}

export function PolicySection({ title, first, children }: { title: string; first?: boolean; children: ReactNode }) {
  return (
    <details open={first} className="group rounded-3xl border border-line bg-white px-4 shadow-[0_8px_16px_-12px_#12397d38]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 text-[15px] font-extrabold">
        {title} <CaretDownIcon size={17} weight="bold" className="shrink-0 text-blue group-open:rotate-180" />
      </summary>
      <div className="space-y-3 pb-5 text-sm leading-6 text-steel">{children}</div>
    </details>
  );
}
