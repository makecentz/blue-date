"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarHeartIcon,
  ChatTextIcon,
  ClockIcon,
  MapPinIcon,
  PaperPlaneTiltIcon,
} from "@phosphor-icons/react";
import { Field, Photo, inputCls } from "@/components/ui";
import {
  CalendarTile,
  CalendarTools,
  displayTime,
  panel,
  primary,
  quiet,
  SafetyNote,
  secondary,
  useChange,
  useZone,
} from "./Schedule";
import { invite, respond } from "./actions";

export type Match = { mid: string; person: string; display_name: string; photo: string | null; slots: string[] };
export type Plan = {
  id: string;
  match_id: string;
  inviter: string;
  activity: string;
  venue: string;
  starts_at: string;
  status: "pending" | "accepted";
};

function suggest(slot: string) {
  const start = new Date();
  const earliest = Date.now() + 2 * 3600_000;
  start.setHours(slot.endsWith("mornings") ? 10 : slot.endsWith("afternoons") ? 14 : 18, 0, 0, 0);
  for (let i = 0; i <= 7; i++) {
    if (+start >= earliest && [0, 6].includes(start.getDay()) === slot.startsWith("Weekend")) break;
    start.setDate(start.getDate() + 1);
  }
  return new Date(start.getTime() - start.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function Invitation({ plans, matches, initial }: { plans: Plan[]; matches: Match[]; initial: string }) {
  const [mid, setMatch] = useState(matches.some((m) => m.mid === initial) ? initial : "");
  const [when, setWhen] = useState("");
  const [idea, setIdea] = useState("");
  const [venue, setVenue] = useState("");
  const { pending, save, status } = useChange();
  const zone = useZone();
  const person = matches.find((m) => m.mid === mid);
  const waiting = plans.some((p) => p.match_id === mid && p.status === "pending");
  return (
    <form
      id="new-plan"
      className={panel + " scroll-mt-24 space-y-4"}
      onSubmit={(e) => {
        e.preventDefault();
        if (!Number.isFinite(Date.parse(when))) return;
        save(
          () => invite(mid, idea, venue, new Date(when).toISOString()),
          "Invitation sent. Your match can respond in Date plans.",
          () => {
            setWhen("");
            setIdea("");
            setVenue("");
          },
        );
      }}
    >
      <h2 className="text-xl font-extrabold tracking-tight">Invite a match</h2>
      <Field label="Who would you like to meet?">
        <select
          required
          value={mid}
          className={inputCls}
          onChange={(e) => {
            setMatch(e.target.value);
            setWhen("");
          }}
        >
          <option value="">Choose a match</option>
          {matches.map((m) => (
            <option key={m.mid} value={m.mid}>
              {m.display_name}
            </option>
          ))}
        </select>
      </Field>
      {person && (
        <div className="rounded-2xl bg-mist p-4">
          <Link
            href={"/profile/" + person.person}
            className="flex items-center gap-3 text-sm font-bold hover:underline"
          >
            <Photo className="size-10 shrink-0 rounded-full" src={person.photo} name={person.display_name} />
            <span className="truncate">{person.display_name}</span>
            <ArrowRightIcon size={18} />
          </Link>
          {waiting ? (
            <p className="mt-2 text-sm">You have a pending invitation together.</p>
          ) : (
            <>
              <p className="mt-3 text-sm">
                {person.slots.length
                  ? "You’re both free then. Pick a time to try."
                  : "No shared slots yet. Ask when they’re free in chat."}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {person.slots.map((slot) => (
                  <button
                    type="button"
                    className="rounded-full border border-line bg-white px-3 py-2 text-xs font-bold text-blue hover:border-blue"
                    key={slot}
                    onClick={() => setWhen(suggest(slot))}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {!waiting && (
        <>
          <Field label="Date idea">
            <input
              type="text"
              className={inputCls}
              placeholder="What do you have in mind?"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              minLength={2}
              maxLength={80}
              required
            />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {["Coffee", "Lunch break", "Gallery walk", "Dinner"].map((i) => (
              <button
                key={i}
                type="button"
                aria-pressed={idea === i}
                onClick={() => setIdea(i)}
                className="rounded-full bg-ice px-3 py-2 text-xs font-bold text-blue hover:underline aria-pressed:bg-blue aria-pressed:text-white"
              >
                {i}
              </button>
            ))}
          </div>
          <Field label="Public meeting place">
            <input
              className={inputCls}
              placeholder="Venue name, street & city"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              required
              minLength={3}
              maxLength={160}
            />
          </Field>
          <Field label="Date and time" hint={"Your time zone · " + zone.replaceAll("_", " ")}>
            <input
              className={inputCls + " min-w-0 appearance-none"}
              type="datetime-local"
              required
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </Field>
          <button className={primary + " w-full"} disabled={pending}>
            <PaperPlaneTiltIcon size={18} />
            {pending ? "Sending…" : "Send invitation"}
          </button>
        </>
      )}
      {status}
    </form>
  );
}

function DateCard({ plan, match, me, started }: { plan: Plan; match: Match; me: string; started: boolean }) {
  const { pending, save, status } = useChange();
  const zone = useZone();
  const accepted = plan.status === "accepted";
  const received = !accepted && me !== plan.inviter;
  const [confirm, setConfirm] = useState(false);
  return (
    <article className={panel + " min-w-0 [overflow-wrap:anywhere]"}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <Link
          href={"/matches/" + plan.match_id}
          className="flex min-w-0 items-center gap-2 font-bold hover:text-blue"
        >
          <Photo src={match.photo} name={match.display_name} className="size-9 shrink-0 rounded-full" />
          <span className="truncate">{match.display_name}</span>
          <ChatTextIcon className="shrink-0 text-blue" size={19} />
        </Link>
        <span className="rounded-full bg-ice px-3 py-1.5 text-xs font-bold text-blue">
          {accepted ? (started ? "Recent" : "Confirmed") : received ? "Your turn" : "Invite sent"}
        </span>
      </header>
      <div className="mt-4 flex items-start gap-4">
        <CalendarTile starts={plan.starts_at} zone={zone} />
        <div className="min-w-0 space-y-1.5">
          <h3 className="text-lg font-extrabold tracking-tight">{plan.activity}</h3>
          <p className="flex items-start gap-1.5 text-sm">
            <ClockIcon size={17} className="mt-0.5 shrink-0 text-steel" />
            {displayTime(plan.starts_at, zone)}
          </p>
          <p className="flex items-start gap-1.5 text-sm">
            <MapPinIcon size={17} className="mt-0.5 shrink-0 text-steel" />
            {plan.venue}
          </p>
        </div>
      </div>
      {!started && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {received ? (
            <>
              <button
                className={primary}
                disabled={pending}
                onClick={() => save(() => respond(plan.id, "accepted"), "Plan confirmed.")}
              >
                Accept
              </button>
              <button
                className={quiet}
                disabled={pending}
                onClick={() => save(() => respond(plan.id, "declined"), "Invitation declined.")}
              >
                Decline
              </button>
            </>
          ) : confirm ? (
            <>
              <button
                className={quiet}
                disabled={pending}
                onClick={() => save(() => respond(plan.id, "cancelled"), "Plan cancelled.")}
              >
                Confirm cancellation
              </button>
              <button className={secondary} onClick={() => setConfirm(false)}>
                Keep plan
              </button>
            </>
          ) : (
            <button className="py-1 text-sm font-bold text-steel hover:underline" onClick={() => setConfirm(true)}>
              {accepted ? "Cancel plan" : "Withdraw invitation"}
            </button>
          )}
        </div>
      )}
      {status}
      {accepted && (
        <CalendarTools datePlan id={plan.id} title={plan.activity} venue={plan.venue} starts={plan.starts_at} />
      )}
    </article>
  );
}

export function Planner({
  matches,
  plans,
  me,
  now,
  initialMatch,
  invitesOpen,
}: {
  matches: Match[];
  plans: Plan[];
  me: string;
  now: number;
  initialMatch: string;
  invitesOpen: boolean;
}) {
  const byId = new Map(matches.map((m) => [m.mid, m]));
  const upcoming = plans.filter((p) => Date.parse(p.starts_at) > now && byId.has(p.match_id));
  const recent = plans.filter(
    (p) => Date.parse(p.starts_at) <= now && p.status === "accepted" && byId.has(p.match_id),
  );
  const list = [...upcoming, ...recent.reverse()];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Date plans</h1>
        <Link href="/events" className={quiet}>
          Explore events <ArrowRightIcon size={18} />
        </Link>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          {list.length ? (
            list.map((p) => (
              <DateCard
                key={p.id}
                plan={p}
                match={byId.get(p.match_id)!}
                me={me}
                started={Date.parse(p.starts_at) <= now}
              />
            ))
          ) : (
            <section className={panel + " relative isolate overflow-hidden sm:py-10"}>
              <CalendarHeartIcon
                className="absolute -right-10 -bottom-8 -z-10 -rotate-12 text-ice"
                size={240}
                weight="fill"
                aria-hidden
              />
              <CalendarHeartIcon className="mb-6 text-blue" size={42} weight="duotone" />
              <h2 className="max-w-sm text-2xl font-extrabold tracking-tight">
                {matches.length ? "Your calendar is open" : "Make your first match"}
              </h2>
              <p className="mt-2 max-w-xs text-sm leading-6">
                {matches.length
                  ? "Suggest a place and time. Your invitation goes straight to your match’s chat."
                  : "Once you match, you can compare schedules and send a private invitation here."}
              </p>
              <Link href={matches.length && invitesOpen ? "#new-plan" : "/discover"} className={primary + " mt-5"}>
                {matches.length && invitesOpen ? "Plan a date" : "Discover people"} <ArrowRightIcon size={17} />
              </Link>
            </section>
          )}
          <SafetyNote />
        </div>
        <div className="min-w-0">
          {matches.length && invitesOpen ? (
            <Invitation key={initialMatch} matches={matches} plans={upcoming} initial={initialMatch} />
          ) : (
            <section className={panel}>
              <h2 className="text-xl font-extrabold">
                {invitesOpen ? "Find time together" : "Invitations are paused"}
              </h2>
              <p className="mt-3 text-sm leading-6">
                {invitesOpen
                  ? "Add your usual days off and free evenings. We’ll highlight the times you and your matches have in common."
                  : "You can still manage existing invitations and message your matches."}
              </p>
              <Link className={secondary + " mt-5"} href={invitesOpen ? "/account" : "/matches"}>
                {invitesOpen ? "Review my availability" : "Go to messages"}
              </Link>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
