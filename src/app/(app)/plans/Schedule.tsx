"use client";

import { useState, useTransition, useSyncExternalStore, type ReactNode } from "react";
import { CalendarPlusIcon, ShareNetworkIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import { tellIPhone, useIPhoneApp } from "@/lib/iphone";

const noEvents = () => () => {};
export function useZone() {
  return useSyncExternalStore(
    noEvents,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "UTC",
  );
}

export function displayTime(value: string, timeZone: string) {
  return new Date(value).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone,
  });
}

export function useChange() {
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState("");
  function save(action: () => Promise<string | null>, message: string, onSuccess?: () => void) {
    setFeedback("");
    start(async () => {
      const error = await action().catch(() => "Connection lost. Refresh to check whether your change was saved.");
      setFeedback(error ?? message);
      if (!error) onSuccess?.();
    });
  }
  const status = feedback && (
    <p className="my-2 text-sm font-semibold text-ink" role="status">
      {feedback}
    </p>
  );
  return { pending, save, status };
}

export const panel = "rounded-[26px] border border-line bg-white p-5 shadow-card sm:p-6";
export const action =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition active:scale-[.98] disabled:opacity-50 disabled:cursor-not-allowed ";
export const primary = action + "bg-linear-to-br from-[#3d81ff] via-[#205eff] to-[#1344c9] text-white shadow-[0_9px_19px_-7px_#124eff70] hover:brightness-95";
export const secondary = action + "bg-ice text-blue hover:ring-1 hover:ring-blue";
export const quiet = action + "border border-line text-ink hover:bg-mist";

export function CalendarTile({ starts, zone }: { starts: string; zone: string }) {
  const day = new Date(starts);
  return (
    <span
      aria-hidden
      className="grid w-16 shrink-0 self-start overflow-hidden rounded-2xl border border-line text-center font-bold"
    >
      <span className="bg-blue py-1 text-[11px] tracking-widest text-white uppercase">
        {day.toLocaleString("en-US", { month: "short", timeZone: zone })}
      </span>
      <span className="bg-mist py-1.5 text-2xl tabular-nums">
        {day.toLocaleString("en-US", { day: "2-digit", timeZone: zone })}
      </span>
    </span>
  );
}

export function SafetyNote({ children }: { children?: ReactNode }) {
  return (
    <aside className="rounded-3xl bg-ice p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-extrabold">
        <ShieldCheckIcon size={24} className="text-blue" weight="duotone" /> Before you go
      </h2>
      <p className="mt-2 text-sm leading-6">
        Meet in a busy public place. Arrange your own ride and tell someone you trust where you’ll be.
      </p>
      {children}
      <a className="mt-3 inline-block text-sm font-bold text-blue hover:underline" href="/safety">
        Read the safety guide
      </a>
    </aside>
  );
}

const stamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
const escapeText = (value: string) => value.replace(/[\\;,]/g, "\\$&").replace(/[\r\n]+/g, " ");

// Calendar files stay on this device. The reminder prompts the member, never a third party.
function addToCalendar(id: string, title: string, venue: string, starts: string, reminder = false) {
  const start = new Date(starts);
  if (reminder) start.setMinutes(start.getMinutes() + 60);
  const event = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Blue Date//Meetups//EN",
    "BEGIN:VEVENT",
    "UID:" + id + (reminder ? "-checkin" : "") + "@bluedate",
    "DTSTAMP:" + stamp(new Date()),
    "DTSTART:" + stamp(start),
    "DTEND:" + stamp(new Date(+start + (reminder ? 5 : 60) * 60000)),
    "CLASS:PRIVATE",
    "SUMMARY:" + escapeText(reminder ? "Check in with my trusted contact" : title),
    ...(!reminder ? ["LOCATION:" + escapeText(venue)] : []),
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Personal reminder",
    reminder ? "TRIGGER:PT0S" : "TRIGGER:-PT30M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  const file = URL.createObjectURL(new Blob([event], { type: "text/calendar;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = file;
  anchor.download = reminder ? "check-in.ics" : "plan.ics";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(file), 10000);
}

export function CalendarTools({
  id,
  title,
  venue,
  starts,
  datePlan = false,
}: {
  id: string;
  title: string;
  venue: string;
  starts: string;
  datePlan?: boolean;
}) {
  const [feedback, setFeedback] = useState("");
  const zone = useZone();
  const iPhone = useIPhoneApp();
  const details =
    "I’m meeting someone at " +
    venue +
    " on " +
    displayTime(starts, zone) +
    ". Can you check in with me an hour later?";
  async function share(text: string) {
    setFeedback("");
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setFeedback("Copied. Paste into a private message to a trusted contact.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setFeedback("Could not share automatically. Copy this message: " + text);
    }
  }
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button className={quiet} onClick={() =>
        iPhone ? tellIPhone({ type: "calendar", title, venue, starts }) : addToCalendar(id, title, venue, starts)}>
        <CalendarPlusIcon size={18} /> Add to calendar
      </button>
      {datePlan && (
        <details className="w-full border-t border-line pt-3">
          <summary className="cursor-pointer text-sm font-bold text-blue">Share plans &amp; check in</summary>
          <p className="my-3 text-sm leading-relaxed">{details}</p>
          <div className="flex flex-wrap gap-2">
            <button className={secondary} onClick={() => share(details)}>
              <ShareNetworkIcon size={18} /> Share with a friend
            </button>
            <button className={quiet} onClick={() =>
              iPhone ? tellIPhone({ type: "checkIn", title, venue, starts }) : addToCalendar(id, title, venue, starts, true)}>
              {iPhone ? "Set a check-in" : "Save check-in reminder"}
            </button>
            <button className={quiet} onClick={() => share("Just checking in. I’m safe.")}>
              Share “I’m safe”
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-steel">
            {iPhone
              ? "Your iPhone will ask if you’re OK at the time you choose."
              : "Import the reminder into your calendar for an alert one hour after the date starts."}{" "}
            Blue Date doesn’t monitor your location or contact anyone automatically.
          </p>
          {feedback && (
            <p role="status" className="mt-2 break-words text-sm font-bold">
              {feedback}
            </p>
          )}
        </details>
      )}
    </div>
  );
}
