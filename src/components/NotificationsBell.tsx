"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BellIcon,
  CalendarHeartIcon,
  ChatCircleTextIcon,
  CheckIcon,
  EyeIcon,
  GearIcon,
  HeartIcon,
  HeartStraightIcon,
  TicketIcon,
} from "@phosphor-icons/react";
import { Photo } from "@/components/ui";
import { nowMs } from "@/lib/plans";
import { useZone } from "@/app/(app)/plans/Schedule";
import { createClient } from "@/lib/supabase/client";
import { showBrowserAlert } from "@/app/(app)/notifications/browser-alert";
import { categories, type Activity, type Feed, browserKey } from "@/app/(app)/notifications/model";

const icons = {
  likes: HeartIcon,
  messages: ChatCircleTextIcon,
  views: EyeIcon,
  matches: HeartStraightIcon,
  plans: CalendarHeartIcon,
  events: TicketIcon,
};
const hints = {
  likes: "See your latest likes.",
  messages: "Open the conversation.",
  views: "Review profile activity.",
  matches: "Start a conversation.",
  plans: "Review your date plans.",
  events: "Browse local events.",
};
const changed = "blue-date:alerts";

function unread(item: Activity, seen: string | null) {
  return !seen || Date.parse(item.happened_at) > Date.parse(seen);
}

async function fetchFeed(): Promise<Feed | null> {
  const { data, error } = await createClient().rpc("blue_date_notifications");
  if (error || !data) return null;
  return data;
}

async function maybeAlert(feed: Feed, previous: Feed | null, openFeed: () => void) {
  if (
    !previous ||
    previous.member !== feed.member ||
    !document.hidden ||
    feed.muted ||
    !("Notification" in window)
  )
    return;
  const latest = feed.items[0];
  if (!latest || !unread(latest, feed.seen) || Notification.permission !== "granted") return;
  if (previous.items[0] && Date.parse(latest.happened_at) <= Date.parse(previous.items[0].happened_at)) return;
  try {
    const key = browserKey(feed.member);
    if (localStorage.getItem(key) !== "on" || localStorage.getItem(key + ":latest") === latest.happened_at) return;
    await showBrowserAlert("activity", openFeed);
    localStorage.setItem(key + ":latest", latest.happened_at);
  } catch {
    // Browser policy may disable notifications or local storage for this device.
  }
}

export function ActivityList({
  data,
  compact = false,
  photos = {},
  onClose,
}: {
  data: Feed;
  compact?: boolean;
  photos?: Record<string, string>;
  onClose?: () => void;
}) {
  const [onlyUnread, setOnlyUnread] = useState(false);
  const zone = useZone();
  const formatDay = new Intl.DateTimeFormat("en-US", { timeZone: zone });
  const today = formatDay.format(new Date(nowMs()));
  const [selected, setSelected] = useState<"all" | keyof typeof categories>("all");
  const [failure, setFailure] = useState(false);
  const [pending, start] = useTransition();
  const count = data.items.filter((i) => unread(i, data.seen)).length;
  const items = data.items
    .filter((i) => selected === "all" || i.category === selected)
    .filter((i) => !onlyUnread || unread(i, data.seen))
    .slice(0, compact ? 5 : 100);
  return (
    <>
      <div className={"flex flex-wrap items-center justify-between gap-2 " + (compact ? "p-4 sm:p-5" : "pb-3")}>
        {compact ? <h2 className="font-extrabold">Notifications</h2> : (
          <select aria-label="Filter activity" value={selected} onChange={(e) => setSelected(e.target.value as typeof selected)}
            className="min-h-10 rounded-full border border-line bg-white px-3 text-sm font-bold">
            <option value="all">All activity</option>
            {(Object.keys(categories) as (keyof typeof categories)[]).map((key) => (
              <option value={key} key={key}>{categories[key]}</option>
            ))}
          </select>
        )}
        {count > 0 && (
          <button
            disabled={pending}
            className="flex min-h-9 items-center gap-1 text-xs font-bold text-blue hover:underline disabled:opacity-50"
            onClick={() => {
              setFailure(false);
              start(async () => {
                const { error } = await createClient().rpc("blue_date_mark_seen");
                if (error) return setFailure(true);
                window.dispatchEvent(new Event(changed));
              });
            }}
          >
            <CheckIcon size={16} />
            {pending ? "Updating…" : "Mark all as read"}
          </button>
        )}
      </div>
      {failure && (
        <p role="alert" className="px-5 pb-3 text-sm">
          Couldn’t mark these as read. Try again.
        </p>
      )}
      {!compact && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 rounded-[20px] bg-ice p-1">
            {([false, true] as const).map((only) => (
              <button key={String(only)} aria-pressed={onlyUnread === only} onClick={() => setOnlyUnread(only)}
                className="min-h-10 rounded-2xl text-sm font-bold text-steel aria-pressed:bg-white aria-pressed:text-blue aria-pressed:shadow-card">
                {only ? "Unread " + count : "All"}
              </button>
            ))}
          </div>
          {(["Today", "Earlier"] as const).map((group) => {
            const rows = items.filter((i) => (formatDay.format(new Date(i.happened_at)) === today) === (group === "Today"));
            if (!rows.length) return null;
            return (
              <section key={group}>
                <h2 className="mb-3 text-xl font-extrabold tracking-tight">{group}</h2>
                <ul className={group === "Today" ? "space-y-3" : "divide-y divide-line rounded-3xl border border-line bg-white shadow-card"}>
                  {rows.map((item, i) => {
                    const Icon = icons[item.category];
                    const fresh = unread(item, data.seen);
                    const photo = photos[item.destination];
                    const date = new Date(item.happened_at);
                    const mins = Math.max(0, Math.floor((nowMs() - date.getTime()) / 60000));
                    return (
                      <li key={item.happened_at + item.category + i} className={group === "Today" ? "rounded-3xl border border-line bg-white shadow-card" : ""}>
                        <Link href={item.destination} onClick={onClose} className="flex min-h-20 items-center gap-3 rounded-3xl px-4 py-3 transition hover:bg-ice">
                          {photo ? <Photo className="size-12 shrink-0 rounded-full" src={photo} name={item.label} /> :
                            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ice text-blue">
                              <Icon size={21} weight="duotone" />
                            </span>}
                          <div className="min-w-0 flex-1">
                            <p className={"text-[15px] [overflow-wrap:anywhere] " + (fresh ? "font-extrabold" : "font-bold")}>{item.label}</p>
                            <p className="mt-0.5 text-[13px] text-steel">{hints[item.category]}</p>
                          </div>
                          {fresh && <span className="sr-only">Unread</span>}
                          <time className={"shrink-0 text-xs " + (fresh ? "font-bold text-blue" : "text-steel")} dateTime={item.happened_at}
                            suppressHydrationWarning title={date.toLocaleString("en-US", { timeZone: zone })}>
                            {group === "Earlier" ? date.toLocaleString("en-US", { month: "short", day: "numeric", timeZone: zone })
                              : mins < 1 ? "Now" : mins < 60 ? mins + "m" : Math.floor(mins / 60) + "h"}
                          </time>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      {items.length ? compact && (
        <ul className="divide-y divide-line border-t border-line">
          {items.map((item, n) => {
            const Icon = icons[item.category];
            const fresh = unread(item, data.seen);
            return (
              <li key={item.category + item.happened_at + n}>
                <Link
                  href={item.destination}
                  onClick={onClose}
                  className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-mist sm:px-5"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ice text-blue">
                    <Icon size={21} weight="duotone" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={"text-sm [overflow-wrap:anywhere] " + (fresh ? "font-bold" : "font-medium")}>
                      {item.label}
                    </p>
                    <time
                      className="mt-1 block text-xs text-steel"
                      suppressHydrationWarning
                      dateTime={item.happened_at}
                    >
                      {new Date(item.happened_at).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </time>
                  </div>
                  {fresh && (
                    <span className="size-2 shrink-0 rounded-full bg-blue">
                      <span className="sr-only">Unread</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="border-t border-line px-5 py-9 text-center">
          <BellIcon className="mx-auto text-blue" size={32} weight="duotone" />
          <p className="mt-3 font-bold">
            {onlyUnread ? "No unread" : "No recent"} {selected === "all" ? "activity" : categories[selected].toLowerCase()}
          </p>
          <p className="mt-1 text-sm text-steel">Choose what shows up in Settings.</p>
        </div>
      )}
      {compact && (
        <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm font-bold text-blue">
          <Link href="/notifications" onClick={onClose}>
            All activity
          </Link>
          <Link className="inline-flex items-center gap-1" href="/settings#alerts" onClick={onClose}>
            <GearIcon size={17} /> Settings
          </Link>
        </div>
      )}
    </>
  );
}

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [feed, setFeed] = useState<Feed | null>(null);
  const [failed, setFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const previous = useRef<Feed | null>(null);
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    let cancelled = false;
    let fetching = false;
    async function refresh() {
      if (fetching) return;
      fetching = true;
      const next = await fetchFeed().catch(() => null);
      fetching = false;
      if (cancelled) return;
      setFailed(!next);
      if (next) {
        void maybeAlert(next, previous.current, () => router.push("/notifications"));
        previous.current = next;
        setFeed(next);
      } else {
        previous.current = null;
        setFeed(null);
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    window.addEventListener(changed, refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener(changed, refresh);
    };
  }, [path, open, router]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const count = feed?.items.filter((i) => unread(i, feed.seen)).length ?? 0;
  return (
    <div ref={root} className="relative">
      <button
        type="button"
        ref={trigger}
        className="relative grid size-10 place-items-center rounded-full border border-line bg-white text-ink transition hover:bg-ice max-lg:size-11"
        aria-label={"Notifications, " + count + " unread"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <BellIcon size={21} />
        {count > 0 && (
          <span className="absolute -top-1 -right-1 rounded-full bg-blue px-1.5 py-0.5 text-[10px] font-bold text-white ring-2 ring-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      {open && (
        <section
          aria-label="Recent notifications"
          className="fixed inset-x-3 top-[calc(4rem+env(safe-area-inset-top))] z-50 max-h-[75dvh] overflow-y-auto overscroll-contain rounded-3xl border border-line bg-white text-left text-ink shadow-card sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-[23rem]"
        >
          {feed ? (
            <ActivityList compact data={feed} onClose={() => setOpen(false)} />
          ) : (
            <p role="status" className="p-5 text-sm">
              {failed ? "Couldn’t load your activity." : "Loading notifications…"}
            </p>
          )}
        </section>
      )}
    </div>
  );
}

export function NotificationCenter({ initial, photos }: { initial: Feed; photos?: Record<string, string> }) {
  const [data, setData] = useState(initial);
  useEffect(() => {
    let live = true;
    const refresh = async () => {
      const next = await fetchFeed().catch(() => null);
      if (live && next && next.member === initial.member) setData(next);
    };
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener(changed, refresh);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener(changed, refresh);
    };
  }, [initial.member]);
  return <ActivityList data={data} photos={photos} />;
}
