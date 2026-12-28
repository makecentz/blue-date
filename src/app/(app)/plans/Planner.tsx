"use client";

import { useState } from "react";
import Link from "next/link";
import { MemberTitle } from "@/components/MemberTitle";
import { ArrowRightIcon, CalendarHeartIcon, CaretLeftIcon, ChatTextIcon, CheckCircleIcon, MapPinIcon, PlusIcon } from "@phosphor-icons/react";
import { Photo } from "@/components/ui";
import { ChatLocked } from "@/components/ChatLocked";
import { chatLock, type ChatAccess } from "@/lib/chat-access";
import { CalendarTools, displayTime, panel, primary, quiet, SafetyNote, secondary, useChange, useZone } from "./Schedule";
import { respond } from "./actions";
import { DateCover } from "./DateCover";
import { Invitation } from "./Invitation";

export type Match = { mid: string; person: string; display_name: string; photo: string | null; slots: string[]; access: ChatAccess };
export type Plan = {
  id: string;
  match_id: string;
  inviter: string;
  activity: string;
  venue: string;
  starts_at: string;
  status: "pending" | "accepted";
};


type Decision = "accepted" | "declined" | "cancelled";
const feedback = { accepted: "Plan confirmed.", declined: "Invitation declined.", cancelled: "Plan cancelled." };

function DateCard({ plan, match, me, started, onChange }: {
  plan: Plan; match: Match; me: string; started: boolean; onChange: (decision: Decision) => void;
}) {
  const { pending, save, status } = useChange();
  const zone = useZone();
  function decide(decision: Decision) {
    save(() => respond(plan.id, decision), "", () => onChange(decision));
  }
  const accepted = plan.status === "accepted";
  const received = !accepted && me !== plan.inviter;
  const [confirm, setConfirm] = useState(false);
  const [details, setDetails] = useState(false);
  const [idea, ...lines] = plan.activity.split("\n");
  return (
    <article className="min-w-0 rounded-[28px] border border-line bg-white p-2.5 shadow-card [overflow-wrap:anywhere]">
      <DateCover idea={idea} className="h-40 p-4 sm:h-52">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#fff] px-3 py-2 text-xs font-bold text-[#1249db]">
          {accepted && <CheckCircleIcon size={16} weight="bold" />}
          {accepted ? started ? "Past date" : "Confirmed" : received ? "Your turn" : "Invite sent"}
        </span>
      </DateCover>
      <div className="mx-2 space-y-4 py-4">
        <div className="flex items-center gap-3 border-b border-line pb-4">
          <Link href={"/profile/" + match.person} aria-label={"View " + match.display_name}>
            <Photo src={match.photo} name={match.display_name} className="size-12 rounded-full" />
          </Link>
          <div>
            <h3 className="text-xl font-extrabold tracking-tight">{idea} with {match.display_name}</h3>
            <p className="text-sm text-steel">{displayTime(plan.starts_at, zone)}</p>
          </div>
        </div>
        <p className="flex items-center gap-2 text-sm">
          <MapPinIcon className="shrink-0 text-blue" size={20} weight="fill" /> {plan.venue}
        </p>
        {lines.length > 0 && <p className="whitespace-pre-wrap rounded-2xl bg-mist p-3 text-sm">{lines.join("\n")}</p>}
        {received && (
          <div className="grid grid-cols-2 gap-2">
            <button className={primary} disabled={pending} onClick={() => decide("accepted")}>Accept</button>
            <button className={quiet} disabled={pending} onClick={() => decide("declined")}>Decline</button>
          </div>
        )}
        <div className="flex gap-3">
          <Link href={"/matches/" + plan.match_id} className={secondary + " flex-1"}>Message <ChatTextIcon size={18} /></Link>
          {!received && (
            <button className={quiet + " flex-1"} aria-expanded={details} onClick={() => { setDetails(!details); setConfirm(false); }}>
              {details ? "Close" : "Details"} <ArrowRightIcon size={18} />
            </button>
          )}
        </div>
        {status}
        {details && (
          <>
            {accepted && <CalendarTools datePlan id={plan.id} title={idea} venue={plan.venue} starts={plan.starts_at} />}
            {!started && (confirm ? (
              <div className="flex flex-wrap gap-2">
                <button className={quiet} disabled={pending} onClick={() => decide("cancelled")}>Confirm cancellation</button>
                <button className={secondary} disabled={pending} onClick={() => setConfirm(false)}>Keep plan</button>
              </div>
            ) : (
              <button className="p-2 text-sm font-bold text-steel hover:underline" onClick={() => setConfirm(true)}>
                {accepted ? "Cancel plan" : "Withdraw invitation"}
              </button>
            ))}
          </>
        )}
      </div>
    </article>
  );
}

export function Planner({ matches, plans, me, photo, now, initialMatch, invitesOpen }: {
  matches: Match[];
  plans: Plan[];
  me: string;
  photo: string | null;
  now: number;
  initialMatch: string;
  invitesOpen: boolean;
}) {
  const byId = new Map(matches.map((m) => [m.mid, m]));
  const visible = plans.filter((p) => byId.has(p.match_id));
  const future = visible.filter((p) => Date.parse(p.starts_at) > now);
  const tabs = {
    Upcoming: future.filter((p) => p.status === "accepted"),
    Invites: future.filter((p) => p.status === "pending"),
    Past: visible.filter((p) => Date.parse(p.starts_at) <= now && p.status === "accepted").reverse(),
  };
  const waiting = new Set(tabs.Invites.map((p) => p.match_id));
  const [tab, setTab] = useState<keyof typeof tabs>(waiting.has(initialMatch) || (!tabs.Upcoming.length && tabs.Invites.length) ? "Invites" : "Upcoming");
  const [target, setTarget] = useState(waiting.has(initialMatch) ? "" : initialMatch);
  const [notice, setNotice] = useState("");
  const changed = (decision: Decision) => {
    if (decision === "accepted") setTab("Upcoming");
    setNotice(feedback[decision]);
    window.scrollTo(0, 0);
  };
  const person = byId.get(target);
  const canInvite = invitesOpen && matches.length > 0;
  const choose = (mid: string) => {
    setNotice("");
    setTarget(mid);
    window.scrollTo(0, 0);
  };
  const start = () => choose(matches.length === 1 && !waiting.has(matches[0].mid) ? matches[0].mid : "choose");
  const selectMatch = (match: Match) => {
    if (waiting.has(match.mid)) {
      setTab("Invites");
      choose("");
    } else choose(match.mid);
  };
  const pick = (
    <section className={panel}>
      <h2 className="text-xl font-extrabold tracking-tight">
        {!invitesOpen ? "Invitations are paused" : canInvite ? "Who would you like to meet?" : "Find time together"}
      </h2>
      {canInvite ? (
        <div className="mt-2 divide-y divide-line">
          {matches.map((m) => (
            <button key={m.mid} className="flex w-full items-center gap-3 py-3 text-left hover:text-blue" onClick={() => selectMatch(m)}>
              <Photo src={m.photo} name={m.display_name} className="size-12 shrink-0 rounded-full" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{m.display_name}</span>
                <span className="text-xs text-steel">{waiting.has(m.mid) ? "View pending invitation" : chatLock(m.display_name, m.access) ? "Membership needed" : m.slots.join(" · ") || "Suggest a time"}</span>
              </span>
              <ArrowRightIcon size={18} className="shrink-0 text-blue" />
            </button>
          ))}
        </div>
      ) : (
        <>
          <p className="mt-3 text-sm leading-6">{invitesOpen
            ? "Add your availability so you can see when you and your matches are both free."
            : "You can still manage existing invitations and message your matches."}</p>
          <Link className={secondary + " mt-4"} href={invitesOpen ? "/account" : "/matches"}>
            {invitesOpen ? "Review my availability" : "Go to messages"}
          </Link>
        </>
      )}
    </section>
  );
  if (person && canInvite && !waiting.has(target) && chatLock(person.display_name, person.access)) return (
    <div id="new-plan" className="mx-auto max-w-xl scroll-mt-[env(safe-area-inset-top)] space-y-4 lg:scroll-mt-28">
      <button className={quiet} onClick={() => choose("")}><CaretLeftIcon /> Back to plans</button>
      <h1 className="text-xl font-extrabold tracking-tight">Plan a date with {person.display_name}</h1>
      <p className="text-sm text-steel">Date invitations are part of member chat.</p>
      <ChatLocked name={person.display_name} access={person.access} />
    </div>
  );
  if (person && canInvite && !waiting.has(target)) return (
    <div id="new-plan" className="scroll-mt-[env(safe-area-inset-top)] lg:scroll-mt-28">
      <Invitation key={target} match={person} photo={photo} back={() => choose("")}
        sent={() => { choose(""); setNotice("Invitation sent. Your match can respond in Plans."); setTab("Invites"); }} />
    </div>
  );
  if (target === "choose" && canInvite) return (
    <div className="mx-auto max-w-xl space-y-4">
      <button className={quiet} onClick={() => choose("")}><CaretLeftIcon /> Back to plans</button>
      {pick}
    </div>
  );
  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <MemberTitle group="dates">Your plans</MemberTitle>
        {canInvite && <button className="bd-action grid size-12 place-items-center rounded-full text-white" aria-label="Plan a date" onClick={start}><PlusIcon size={22} /></button>}
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className="member-tabs grid-cols-3">
            {(Object.keys(tabs) as (keyof typeof tabs)[]).map((name) => (
              <button key={name} aria-pressed={tab === name} onClick={() => { setTab(name); setNotice(""); }}
                className="text-sm text-steel">
                {name}{name === "Invites" && tabs.Invites.length > 0 ? " " + tabs.Invites.length : ""}
              </button>
            ))}
          </div>
          {notice && <p role="status" className="rounded-2xl bg-ice p-4 text-sm font-bold text-blue">{notice}</p>}
          {tab === "Past" && <p className="text-sm text-steel">Confirmed dates from the past 30 days</p>}
          {tabs[tab].length ? tabs[tab].map((p) => (
            <DateCard key={p.id} plan={p} match={byId.get(p.match_id)!} me={me} started={tab === "Past"} onChange={changed} />
          )) : (
            <section className={panel + " member-wash"}>
              <CalendarHeartIcon className="mb-5 text-blue" size={42} weight="duotone" />
              <h2 className="text-2xl font-extrabold tracking-tight">
                {tab === "Past" ? "No recent dates" : tab === "Invites" ? "No pending invites" : "Your calendar is open"}
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-6">
                {canInvite ? "Compare schedules and suggest a place and time to meet." : "Your confirmed dates and private invitations will appear here."}
              </p>
              {canInvite ? <button className={primary + " mt-5"} onClick={start}>Plan a date <ArrowRightIcon size={17} /></button>
                : <Link className={primary + " mt-5"} href="/discover">Discover people <ArrowRightIcon size={17} /></Link>}
            </section>
          )}
          <SafetyNote />
          <Link className="block py-2 text-center text-sm font-bold text-blue hover:underline" href="/events">Find local events</Link>
        </div>
        <div className={canInvite ? "hidden lg:block" : ""}>{pick}</div>
      </div>
    </div>
  );
}
