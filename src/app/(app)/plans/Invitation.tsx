"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRightIcon, CalendarBlankIcon, CaretLeftIcon, CaretRightIcon, CheckIcon, GlobeHemisphereWestIcon,
  HeartIcon, PaperPlaneTiltIcon, ShieldCheckIcon, SparkleIcon,
} from "@phosphor-icons/react";
import { Photo, Field, inputCls } from "@/components/ui";
import { nowMs } from "@/lib/plans";
import type { Match } from "./Planner";
import { dateKey, dateOffset, sharedWindow, suggestedTime, validTime, windows } from "./time";
import { displayTime, primary, useChange, useZone } from "./Schedule";
import { DateCover } from "./DateCover";
import { invite } from "./actions";

type Props = {
  match: Match;
  photo: string | null;
  back: () => void;
  sent: () => void;
};

const noEvents = () => () => {};
const chip = "member-choice rounded-full border border-line bg-white px-3 py-2 text-sm font-bold hover:border-blue aria-pressed:bg-blue aria-pressed:text-white";
const circle = "grid size-11 place-items-center rounded-full border border-line bg-white hover:border-blue";
const label = (day: string, format: Intl.DateTimeFormatOptions) =>
  new Date(day + "T12:00").toLocaleDateString("en-US", format);

// A direct link from chat needs to wait for the device's clock and time zone.
export function Invitation(props: Props) {
  const ready = useSyncExternalStore(noEvents, () => true, () => false);
  return ready ? <ChooseTime {...props} /> : <p role="status">Checking your time zone…</p>;
}

function ChooseTime({ match, photo, back, sent }: Props) {
  const [now] = useState(nowMs);
  const today = dateKey(new Date(now));
  const end = dateOffset(today, 180);
  const [{ day, period }, setChoice] = useState(() => suggestedTime(match.slots, now));
  const [time, setTime] = useState("");
  const [details, setDetails] = useState(false);
  const [idea, setIdea] = useState("Coffee");
  const [venue, setVenue] = useState("");
  const [note, setNote] = useState("");
  const zone = useZone();
  const { pending, save, status } = useChange();
  const when = day + "T" + time;
  const valid = validTime(when, now);
  const slot = sharedWindow(day, period);
  const overlap = match.slots.includes(slot);
  const first = dateOffset(day, -((new Date(day + "T12:00").getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => dateOffset(first, i));
  const select = (newDay: string, nextPeriod = period) => {
    if (!newDay || newDay < today || newDay > end) return;
    setChoice({ day: newDay, period: nextPeriod });
    setTime("");
  };
  const showDetails = (value: boolean) => {
    setDetails(value);
    window.scrollTo(0, 0);
  };
  // The one invitation text field stores the activity and optional note together.
  const activity = idea.trim() + (note.trim() ? "\n" + note.trim() : "");
  const noteLimit = Math.max(0, 79 - idea.trim().length);

  return (
    <div className="mx-auto max-w-xl scroll-mt-5 space-y-4 sm:space-y-5">
      <header className="grid grid-cols-[44px_1fr_44px] items-center text-center">
        <button type="button" className={circle} aria-label={details ? "Back to time" : "Back to plans"}
          disabled={pending} onClick={() => details ? showDetails(false) : back()}>
          <CaretLeftIcon size={19} weight="bold" />
        </button>
        <h1 className="text-xl font-extrabold tracking-tight">{details ? "Plan a date" : "Find a time"}</h1>
        {!details && (
          <label className={circle + " relative overflow-hidden text-blue focus-within:ring-2 focus-within:ring-blue"}>
            <CalendarBlankIcon size={21} />
            <input className="absolute inset-0 size-full cursor-pointer opacity-0" type="date" value={day}
              aria-label="Jump to a date" min={today} max={end} onClick={(e) => {
                try { e.currentTarget.showPicker?.(); } catch { /* Native input remains available. */ }
              }}
              onChange={(e) => select(e.target.value)} />
          </label>
        )}
      </header>
      {!details ? (
        <>
          <section className="relative isolate overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_85%_26%,#46a5ff,#1e5eff_40%,#173bb9)] p-4 text-center text-white shadow-soft sm:p-5">
            <div aria-hidden className="absolute -top-5 -right-8 -z-10 size-44 rounded-full bg-[#103cc920] ring-[25px] ring-[#ffffff10] outline outline-offset-[50px] outline-[#ffffff33]" />
            <SparkleIcon weight="fill" size={20} className="absolute top-5 right-6" />
            <div className="mb-2 flex items-center justify-center">
              <Photo className="size-14 rounded-full ring-2 sm:size-16 ring-[#fff9]" src={photo} name="You" />
              <span className="z-10 -mx-2 grid size-9 place-items-center rounded-full bg-[#fff] text-[#205eff]">
                <HeartIcon weight="fill" size={19} />
              </span>
              <Link href={"/profile/" + match.person} aria-label={"View " + match.display_name}>
                <Photo className="size-14 rounded-full ring-2 sm:size-16 ring-[#fff9]" src={match.photo} name={match.display_name} />
              </Link>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight">{overlap ? slot : "Find time together"}</h2>
            <p className="mt-1 text-sm [overflow-wrap:anywhere]">
              {overlap ? "You and " + match.display_name + " share this time off."
                : match.slots.length ? "Shared availability · " + match.slots.join(", ")
                  : "Ask " + match.display_name + " when they’re free in chat."}
            </p>
          </section>
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-extrabold tracking-tight">{label(day, { month: "long", year: "numeric" })}</h2>
              <div className="flex items-center gap-3">
                <button disabled={first <= today} aria-label="Previous week" className="p-2 text-blue disabled:opacity-25"
                  onClick={() => select(dateOffset(first, -1))}><CaretLeftIcon size={17} weight="bold" /></button>
                <button className="flex items-center gap-2 py-2 text-sm font-bold text-blue disabled:opacity-25"
                  disabled={week[6] >= end} onClick={() => select(dateOffset(first, 7))}>
                  Next week <CaretRightIcon size={16} weight="bold" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {week.map((date) => (
                <button key={date} type="button" aria-pressed={date === day}
                  aria-label={label(date, { weekday: "long", month: "long", day: "numeric" })}
                  disabled={date < today || date > end} onClick={() => select(date)}
                  className={"flex flex-col items-center gap-1 rounded-full py-2.5 font-extrabold disabled:opacity-30 aria-pressed:bg-blue aria-pressed:text-white aria-pressed:shadow-soft " +
                    (match.slots.includes(sharedWindow(date, period)) ? "bg-ice text-blue" : "hover:bg-ice")}>
                  <span className="text-xs font-medium">{label(date, { weekday: "narrow" })}</span>{Number(date.slice(-2))}
                </button>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-xl font-extrabold tracking-tight">{label(day, { weekday: "long", month: "long", day: "numeric" })}</h2>
            <div className="my-3 flex flex-wrap gap-1">
              {(Object.keys(windows) as (keyof typeof windows)[]).map((part) => (
                <button type="button" className={chip + " grow capitalize"} key={part} aria-pressed={part === period}
                  onClick={() => select(day, part)}>{part.slice(0, -1)}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {windows[period].map((t) => (
                <button type="button" key={t} disabled={!validTime(day + "T" + t, now)}
                  aria-pressed={time === t} onClick={() => setTime(t)}
                  className={"flex min-h-13 items-center justify-center gap-2 rounded-full border border-line text-base font-bold disabled:opacity-30 " +
                    (time === t ? primary : "bg-white hover:border-blue")}>
                  {new Date(day + "T" + t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  {time === t && <CheckIcon size={17} weight="bold" />}
                </button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-steel">
              <span className="flex items-center gap-1"><GlobeHemisphereWestIcon size={16} /> {zone.replaceAll("_", " ")}</span>
              <label className="flex items-center gap-2">Other time
                <input type="time" className="min-h-10 rounded-xl border border-line bg-white px-2 text-sm text-ink"
                  value={time} onChange={(e) => setTime(e.target.value)} />
              </label>
            </div>
            {time && !valid && <p role="alert" className="mt-2 text-sm">Choose a future time in the next 180 days.</p>}
          </section>
          <button className={primary + " min-h-14 w-full"} disabled={!valid} onClick={() => showDetails(true)}>
            Next, choose a place <ArrowRightIcon size={18} weight="bold" />
          </button>
        </>
      ) : (
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          if (!valid || activity.length > 80) return;
          save(() => invite(match.mid, activity, venue.trim(), new Date(when).toISOString()), "Invitation sent.", sent);
        }}>
          <DateCover idea={idea} className="flex min-h-44 items-end gap-3 p-4">
            <Photo src={match.photo} name={match.display_name} className="size-11 shrink-0 rounded-full ring-2 ring-[#ffffffa0]" />
            <h2 className="text-xl font-extrabold tracking-tight [overflow-wrap:anywhere]">{idea.trim() || "Date"} with {match.display_name}</h2>
          </DateCover>
          <Field label="Date & time">
            <button type="button" className={inputCls + " flex items-center gap-2 text-left text-sm"} onClick={() => showDetails(false)}>
              <CalendarBlankIcon className="shrink-0 text-blue" size={19} /> {displayTime(when, zone)}
              <CaretRightIcon className="ml-auto shrink-0 text-steel" size={16} />
            </button>
          </Field>
          <Field label="Date idea">
            <input required minLength={2} maxLength={80} value={idea} onChange={(e) => setIdea(e.target.value)}
              placeholder="What do you have in mind?" className={inputCls} />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {["Coffee", "Lunch", "Gallery", "Walk", "Dinner"].map((name) => (
              <button key={name} type="button" className={chip} aria-pressed={name === idea} onClick={() => setIdea(name)}>{name}</button>
            ))}
          </div>
          <Field label="Where">
            <input className={inputCls} value={venue} required minLength={3} maxLength={160} placeholder="Public venue, street and city"
              onChange={(e) => setVenue(e.target.value)} />
          </Field>
          <Field label={"A note for " + match.display_name} hint={note.length + " / " + noteLimit}>
            <textarea className={inputCls} rows={2} placeholder="Optional meeting details" value={note}
              maxLength={noteLimit} onChange={(e) => setNote(e.target.value)} />
          </Field>
          {activity.length > 80 && <p role="alert">Shorten the idea or note to fit 80 characters together.</p>}
          <p className="flex items-center gap-3 rounded-2xl bg-ice p-4 text-sm">
            <ShieldCheckIcon size={22} weight="duotone" className="shrink-0 text-blue" />
            Meet in a public place. Keep home and work addresses private.
          </p>
          {status}
          <button className={primary + " min-h-14 w-full"} disabled={pending || activity.length > 80 || idea.trim().length < 2 || venue.trim().length < 3}>
            {pending ? "Sending…" : "Send invitation"} <PaperPlaneTiltIcon size={18} />
          </button>
        </form>
      )}
    </div>
  );
}
