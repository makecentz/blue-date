"use client";
import { useState } from "react";
import Link from "next/link";
import { ChatCircleDotsIcon, ReceiptIcon, ShieldCheckIcon, LockKeyIcon, MagnifyingGlassIcon, CaretDownIcon } from "@phosphor-icons/react";

const questions = [
  [ChatCircleDotsIcon, "When can I chat?", "You can chat with a match when you both have an active Deluxe or VIP membership. If one of you doesn’t, the chat shows who needs to upgrade.", "View chats", "/matches"],
  [ReceiptIcon, "How do I request a refund?", "Choose Billing or refund. Include your receipt ID, the charge date, amount and reason.", "Open a refund request", "/support?topic=Refund#new"],
  [ShieldCheckIcon, "How does verification work?", "Complete the ID and selfie check in your application. You can follow your review status in Blue Date.", "Check verification", "/verify"],
  [LockKeyIcon, "How can I block someone?", "Use the report option on their profile to stop contact. For more help, open a safety request.", "Visit the safety center", "/safety"],
] as const;

export function SupportTopics() {
  const [query, setQuery] = useState("");
  const matches = questions.filter(([, ...terms]) => terms.join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <section>
      <p className="text-[28px] leading-tight font-extrabold tracking-tight">How can we help?</p>
      <p className="mt-2 text-sm text-steel">Search for answers or send a private request.</p>
      <label className="mt-5 flex h-13 items-center gap-3 rounded-2xl border border-line bg-white px-4 text-steel focus-within:border-blue">
        <MagnifyingGlassIcon size={21} className="shrink-0" />
        <input aria-label="Search help topics" placeholder="Search help topics" className="min-w-0 grow bg-transparent text-ink outline-none" type="search" value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <h2 className="my-3 tracking-tight">{query.trim() ? "Search results" : "Common questions"}</h2>
      <div className="divide-y divide-line rounded-3xl border border-line bg-white px-3">
        {matches.map(([Icon, title, body, action, href]) => (
          <details key={title} className="group">
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-2.5 py-2 text-sm font-bold">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ice text-blue"><Icon size={20} /></span>
              {title} <CaretDownIcon className="ml-auto shrink-0 text-blue group-open:rotate-180" />
            </summary>
            <p className="pb-2 pl-1 text-sm leading-6 text-steel">{body}</p>
            <Link href={href} className="mb-4 inline-block pl-1 text-sm font-bold text-blue">{action}</Link>
          </details>
        ))}
        {!matches.length && <p role="status" className="p-4 text-sm text-steel">No matching help topics. Try another term or send a request below.</p>}
      </div>
    </section>
  );
}
