"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon, CaretDownIcon } from "@phosphor-icons/react";

const documents = {
  terms: ["Membership basics", "Read community guidelines", "/guidelines"],
  guidelines: ["Community standards", "Read the terms of service", "/terms"],
  privacy: ["Your information", "Privacy settings", "/settings#privacy"],
  refunds: ["Billing help", "Request a refund", "/support?topic=Refund"],
} as const;

export function PolicyReader({ page, children }: { page: keyof typeof documents; children: ReactNode }) {
  const [heading, action, url] = documents[page];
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2>{heading}</h2>
          <p className="mt-1 text-sm text-steel">Last updated December 25, 2026</p>
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="policy-sections"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ice px-4 text-sm font-bold text-blue transition hover:bg-blue hover:text-white"
          onClick={() => {
            for (const section of body.current?.querySelectorAll("details") ?? []) section.open = !expanded;
          }}
        >
          {expanded ? "Collapse sections" : "Read all sections"}
          <CaretDownIcon weight="bold" className={expanded ? "rotate-180" : ""} />
        </button>
      </div>
      <div id="policy-sections" ref={body} className="divide-y divide-line border-y border-line">
        {children}
      </div>
      <Link href={url} className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-blue hover:underline">
        {action} <ArrowRightIcon size={17} weight="bold" />
      </Link>
    </div>
  );
}

export function PolicySection({ title, first, children }: { title: string; first?: boolean; children: ReactNode }) {
  return (
    <details open={first} className="group">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 py-4 text-base font-extrabold tracking-tight text-ink transition hover:text-blue group-open:text-blue">
        {title}
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mist text-blue transition-colors group-open:bg-ice">
          <CaretDownIcon size={16} weight="bold" className="transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="space-y-3 pb-6 text-[.95rem] leading-7">{children}</div>
    </details>
  );
}
