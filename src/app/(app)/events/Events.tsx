"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  ArrowRightIcon, BookmarkSimpleIcon, CalendarBlankIcon, CaretDownIcon, MapPinIcon,
  MagnifyingGlassIcon, SlidersHorizontalIcon, TicketIcon, UsersThreeIcon,
} from "@phosphor-icons/react";
import { inputCls } from "@/components/ui";
import { CalendarTools, displayTime, panel, primary, quiet, SafetyNote, useChange, useZone } from "../plans/Schedule";
import { DateCover } from "../plans/DateCover";
import { rsvp } from "./actions";

export type EventCard = {
  id: string;
  title: string;
  venue: string;
  city: string;
  state: string;
  description: string;
  starts_at: string;
  capacity: number;
  cancelled: boolean;
  reserved?: number;
  attending?: boolean;
};


function Meetup({ event, enabled, saved, toggle }: {
  event: EventCard; enabled: boolean; saved: boolean; toggle: () => void;
}) {
  const { pending, save, status } = useChange();
  const [expanded, setExpanded] = useState(false);
  const zone = useZone();
  const remaining = Math.max(0, event.capacity - (event.reserved ?? 0));
  const venue = [event.venue, event.city, event.state].join(", ");
  const start = new Date(event.starts_at);
  return (
    <article className="min-w-0 space-y-3 [overflow-wrap:anywhere]">
      <DateCover idea={event.title} className="flex min-h-60 flex-col justify-between gap-16 p-4 sm:min-h-72 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#fff] px-3 py-2 text-xs font-bold text-[#1849da]">
            <CalendarBlankIcon size={16} />
            {start.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: zone })} ·{" "}
            {start.toLocaleString("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone })}
          </span>
          <button className="z-10 grid size-11 shrink-0 place-items-center rounded-full border border-[#fff6] bg-[#081a3c99] backdrop-blur"
            onClick={toggle} aria-pressed={saved} aria-label={"Save " + event.title + " on this device"}>
            <BookmarkSimpleIcon size={23} weight={saved ? "fill" : "regular"} />
          </button>
        </div>
        <div>
          {(event.cancelled || event.attending) && <span className="mb-2 inline-block rounded-full bg-[#071836ac] px-3 py-1 text-sm font-bold">
            {event.cancelled ? "Cancelled" : "You’re going"}</span>}
          <h2 className="text-2xl leading-tight font-extrabold tracking-tight">
            <button className="text-left after:absolute after:inset-0 after:rounded-[22px] focus-visible:after:border-2"
              onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{event.title}</button>
          </h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm">
            <MapPinIcon size={17} className="shrink-0" /> {venue}
            <CaretDownIcon className={"ml-auto shrink-0 " + (expanded ? "rotate-180" : "")} />
          </p>
        </div>
      </DateCover>
      {expanded && <div className={panel + " space-y-4 text-ink"}>
        <p className="text-sm font-bold">{displayTime(event.starts_at, zone)}</p>
        <p className="text-sm leading-relaxed whitespace-pre-line">{event.description}</p>
        {event.cancelled ? (
          <p className="rounded-xl bg-mist p-3 text-sm font-bold">
            This event was cancelled. Remove it from your calendar.
          </p>
        ) : (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-steel">
              <UsersThreeIcon size={20} />
              {remaining ? remaining + (remaining === 1 ? " spot left" : " spots left") : "Fully booked"}
            </p>
            <button
              className={event.attending ? quiet : primary}
              disabled={pending || (!event.attending && (!enabled || remaining < 1))}
              onClick={() =>
                save(
                  () => rsvp(event.id, !event.attending),
                  event.attending ? "Booking cancelled." : "You’re on the guest list.",
                )
              }
            >
              <TicketIcon size={19} />
              {pending
                ? "Saving…"
                : event.attending
                  ? "Cancel RSVP"
                  : !enabled
                    ? "RSVPs paused"
                    : remaining
                      ? "Reserve a spot"
                      : "Full"}
            </button>
          </footer>
        )}
        {status}
        {event.attending && !event.cancelled && (
          <CalendarTools id={event.id} title={event.title} starts={event.starts_at} venue={venue} />
        )}
      </div>}
    </article>
  );
}

// Bookmarks are local to this device and member. They never reserve a seat.
function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener("bd-bookmarks", update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener("bd-bookmarks", update);
  };
}
const filters = { local: "Near me", week: "This week", saved: "Saved", all: "All events", mine: "My RSVPs" };
type Mode = keyof typeof filters;

export function Events({ listings, city, state, enabled, me, now }: {
  listings: EventCard[];
  city: string;
  state: string;
  enabled: boolean;
  me: string;
  now: number;
}) {
  const [mode, setMode] = useState<Mode>("local");
  const [query, setQuery] = useState("");
  const [options, showOptions] = useState(false);
  const [failure, setFailure] = useState(false);
  const key = "bd:bookmarks:" + me;
  const ids = useSyncExternalStore(subscribe, () => {
    try { return window.localStorage.getItem(key) || ""; } catch { return ""; }
  }, () => "");
  const saved = new Set(ids.split(","));
  function toggle(id: string) {
    const next = new Set(saved);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    try {
      window.localStorage.setItem(key, listings.filter((e) => next.has(e.id)).map((e) => e.id).join(","));
      window.dispatchEvent(new Event("bd-bookmarks"));
      setFailure(false);
    } catch { setFailure(true); }
  }
  const rows = listings.filter((e) => {
    const local = e.city.toLowerCase() === city.toLowerCase() && e.state === state.toUpperCase();
    const match = mode === "local" ? local : mode === "mine" ? e.attending
      : mode === "saved" ? saved.has(e.id) : mode === "week" ? local && Date.parse(e.starts_at) <= now + 7 * 86400000 : true;
    return match && [e.title, e.venue, e.city, e.state].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  return (
    <div className="space-y-5 rounded-[28px] bg-linear-to-br from-[#102955] via-[#0a1934] to-[#08152c] p-4 text-white shadow-soft max-sm:-mx-2 sm:p-7">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Local events</h1>
        <button className="grid size-11 shrink-0 place-items-center rounded-full border border-[#fff3] bg-[#ffffff0e]"
          aria-label="Filter events" aria-expanded={options} onClick={() => showOptions(!options)}>
          <SlidersHorizontalIcon size={21} />
        </button>
      </header>
      <button className="flex items-center gap-2 text-sm" onClick={() => showOptions(!options)} aria-expanded={options}>
        <MapPinIcon size={16} weight="fill" /> {mode === "local" || mode === "week" ? city + ", " + state : "All cities"}
        <CaretDownIcon size={15} />
      </button>
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(filters) as Mode[]).map((m) => (
          <button key={m} aria-pressed={mode === m}
            className={(m === "mine" || m === "all") && !options && mode !== m ? "hidden" :
              "inline-flex min-h-10 items-center gap-1 rounded-full border border-[#fff4] bg-[#ffffff15] px-3 py-2 text-[13px] font-bold aria-pressed:border-transparent aria-pressed:bg-[#1e5eff]"}
            onClick={() => { setMode(m); setQuery(""); }}>
            {m === "saved" && <BookmarkSimpleIcon size={16} />}{filters[m]}
          </button>
        ))}
      </div>
      {(options || query) && (
        <label className="relative block text-ink">
          <MagnifyingGlassIcon size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-steel" />
          <input className={inputCls + " ps-11"} type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Event, venue or city" aria-label="Search events" />
        </label>
      )}
      {failure && <p role="alert">Bookmarks are unavailable in this browser.</p>}
      {mode === "saved" && <p className="text-sm">Saved on this device only. Reserve a spot to RSVP.</p>}
      {mode === "week" && <p className="text-sm">The next seven days in {city}</p>}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-4">
          {rows.length ? rows.map((e) => (
            <Meetup key={e.id} event={e} enabled={enabled} saved={saved.has(e.id)} toggle={() => toggle(e.id)} />
          )) : (
            <DateCover idea="market" className="flex min-h-72 flex-col items-start justify-end gap-3 p-5">
              <div className="absolute inset-0 -z-10 bg-[#06143377]" />
              <h2 className="max-w-md text-2xl font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]">
                {query ? "No events match that search" : mode === "mine" ? "No upcoming RSVPs"
                  : mode === "saved" ? "No saved events yet" : mode === "week" ? "No events this week"
                    : mode === "local" ? "No events scheduled in " + city + ", " + state : "No upcoming events"}
              </h2>
              <p className="max-w-xs text-sm leading-6">
                {query ? "Try another venue or city." : mode === "mine" ? "Reserve a spot to see your event details here."
                  : mode === "saved" ? "Use the bookmark on an event to save it here."
                    : "Looking for something to do sooner? Invite a match to coffee or a walk."}
              </p>
              {query ? <button className={primary} onClick={() => setQuery("")}>Clear search</button>
                : mode !== "all" && listings.length ? <button className={primary} onClick={() => setMode("all")}>Browse all events</button>
                  : <Link href="/plans" className={primary}>Make a date plan <ArrowRightIcon size={17} /></Link>}
            </DateCover>
          )}
        </div>
        <div className="space-y-4 text-ink">
          <aside className={panel}>
            <h2 className="font-extrabold">Your RSVP is private</h2>
            <p className="mt-2 text-sm leading-6">
              Other members see how many spots are open. Only you and authorized staff can see your booking. Check
              here for cancellations before heading out.
            </p>
            <button className="mt-4 text-sm font-bold text-blue" onClick={() => { setMode("mine"); setQuery(""); window.scrollTo(0, 0); }}>
              My RSVPs ({listings.filter((e) => e.attending).length})
            </button>
          </aside>
          <SafetyNote />
          <Link className="block text-center text-sm font-bold text-[#bed9ff]" href="/plans">Your plans</Link>
        </div>
      </div>
    </div>
  );
}
