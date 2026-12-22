"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRightIcon,
  ClockIcon,
  MapPinIcon,
  MagnifyingGlassIcon,
  TicketIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { inputCls } from "@/components/ui";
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
} from "../plans/Schedule";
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

function Meetup({ event, enabled }: { event: EventCard; enabled: boolean }) {
  const { pending, save, status } = useChange();
  const zone = useZone();
  const remaining = event.capacity - (event.reserved ?? 0);
  const venue = [event.venue, event.city, event.state].join(", ");
  return (
    <article className={panel + " min-w-0 space-y-4 [overflow-wrap:anywhere]"}>
      <header className="flex items-center gap-4">
        <CalendarTile starts={event.starts_at} zone={zone} />
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-wide text-blue uppercase">
            {event.cancelled ? "Cancelled" : event.attending ? "You’re going" : event.city + ", " + event.state}
          </p>
          <h2 className="mt-1 text-xl leading-tight font-extrabold tracking-tight">{event.title}</h2>
        </div>
      </header>
      <div className="space-y-2 text-sm font-medium">
        <p className="flex items-start gap-2">
          <ClockIcon size={18} className="shrink-0 text-blue" />
          {displayTime(event.starts_at, zone)}
        </p>
        <p className="flex items-start gap-2">
          <MapPinIcon size={18} className="shrink-0 text-blue" />
          {venue}
        </p>
      </div>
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
    </article>
  );
}

export function Events({
  listings,
  city,
  state,
  enabled,
}: {
  listings: EventCard[];
  city: string;
  state: string;
  enabled: boolean;
}) {
  const [mode, setMode] = useState<"local" | "all" | "mine">("local");
  const [query, setQuery] = useState("");
  const local = listings.filter(
    (e) => e.city.toLowerCase() === city.toLowerCase() && e.state === state.toUpperCase(),
  );
  const mine = listings.filter((e) => e.attending);
  const rows = (mode === "mine" ? mine : mode === "local" ? local : listings).filter((e) =>
    [e.title, e.venue, e.city, e.state].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Local events</h1>
        <Link className={quiet} href="/plans">
          Date plans <ArrowRightIcon size={17} />
        </Link>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {(["local", "all", "mine"] as const).map((m) => (
            <button
              key={m}
              aria-pressed={m === mode}
              className={mode === m ? primary : quiet}
              onClick={() => {
                setMode(m);
                setQuery("");
              }}
            >
              {m === "local" ? "My city" : m === "all" ? "All events" : "My RSVPs (" + mine.length + ")"}
            </button>
          ))}
        </div>
        <label className="relative min-w-0 flex-1 sm:max-w-xs">
          <MagnifyingGlassIcon
            size={20}
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-steel"
          />
          <input
            className={inputCls + " ps-11"}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Event, venue or city"
            aria-label="Search events"
          />
        </label>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-4">
          {rows.length ? (
            rows.map((e) => <Meetup key={e.id} event={e} enabled={enabled} />)
          ) : (
            <section className={panel + " relative isolate overflow-hidden sm:py-10"}>
              <TicketIcon
                size={240}
                className="absolute -right-8 -bottom-12 -z-10 -rotate-12 text-ice"
                weight="fill"
                aria-hidden
              />
              <TicketIcon size={42} className="mb-6 text-blue" weight="duotone" />
              <h2 className="max-w-md text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere]">
                {query
                  ? "No events match that search"
                  : mode === "mine"
                    ? "No upcoming RSVPs"
                    : mode === "local"
                      ? "No events scheduled in " + city + ", " + state
                      : "No upcoming events"}
              </h2>
              <p className="mt-2 mb-5 max-w-xs text-sm leading-6">
                {query
                  ? "Try another venue or city."
                  : mode === "mine"
                    ? "Reserve a spot to see your event details here."
                    : "Looking for something to do sooner? Invite a match to a coffee or a walk."}
              </p>
              {query ? (
                <button className={secondary} onClick={() => setQuery("")}>
                  Clear search
                </button>
              ) : mode !== "all" && listings.length ? (
                <button className={primary} onClick={() => setMode("all")}>
                  Browse all events
                </button>
              ) : (
                <Link href="/plans" className={primary}>
                  Make a date plan <ArrowRightIcon size={17} />
                </Link>
              )}
            </section>
          )}
        </div>
        <div className="space-y-4">
          <aside className={panel}>
            <h2 className="font-extrabold">Your RSVP is private</h2>
            <p className="mt-2 text-sm leading-6">
              Other members see how many spots are open. Only you and authorized staff can see your booking. Check
              here for cancellations before heading out.
            </p>
          </aside>
          <SafetyNote />
        </div>
      </div>
    </div>
  );
}
