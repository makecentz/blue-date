"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRightIcon,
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
import { createClient } from "@/lib/supabase/client";
import { categories, type Activity, type Feed, browserKey } from "@/app/(app)/notifications/model";

const icons = {
  likes: HeartIcon,
  messages: ChatCircleTextIcon,
  views: EyeIcon,
  matches: HeartStraightIcon,
  plans: CalendarHeartIcon,
  events: TicketIcon,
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

function maybeAlert(feed: Feed, previous: Feed | null, openFeed: () => void) {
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
    const notice = new Notification("Blue Date", {
      body: "You have new activity. Open Blue Date to catch up.",
      tag: "blue-date",
      icon: "/icon-192.png",
    });
    localStorage.setItem(key + ":latest", latest.happened_at);
    notice.onclick = () => {
      window.focus();
      notice.close();
      openFeed();
    };
  } catch {
    // Browser policy may disable notifications or local storage for this device.
  }
}

export function ActivityList({
  data,
  compact = false,
  onClose,
}: {
  data: Feed;
  compact?: boolean;
  onClose?: () => void;
}) {
  const [selected, setSelected] = useState<"all" | keyof typeof categories>("all");
  const [failure, setFailure] = useState(false);
  const [pending, start] = useTransition();
  const count = data.items.filter((i) => unread(i, data.seen)).length;
  const items = data.items
    .filter((i) => selected === "all" || i.category === selected)
    .slice(0, compact ? 5 : 100);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:p-5">
        <h2 className="font-extrabold">
          {compact ? "Notifications" : count ? count + " unread" : "All caught up"}
        </h2>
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
        <div className="flex flex-wrap gap-2 px-4 pb-4 sm:px-5">
          {(["all", ...Object.keys(categories)] as ("all" | keyof typeof categories)[]).map((k) => (
            <button
              key={k}
              aria-pressed={selected === k}
              className="rounded-full border border-line px-3 py-2 text-xs font-bold hover:bg-ice aria-pressed:border-blue aria-pressed:bg-blue aria-pressed:text-white"
              onClick={() => setSelected(k)}
            >
              {k === "all" ? "All" : categories[k]}
            </button>
          ))}
        </div>
      )}
      {items.length ? (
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
                  {!compact && <ArrowRightIcon size={17} className="text-steel" />}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="border-t border-line px-5 py-9 text-center">
          <BellIcon className="mx-auto text-blue" size={32} weight="duotone" />
          <p className="mt-3 font-bold">
            No recent {selected === "all" ? "activity" : categories[selected].toLowerCase()}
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
        maybeAlert(next, previous.current, () => router.push("/notifications"));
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
        className="relative grid size-10 place-items-center rounded-full border border-line bg-white text-ink transition hover:bg-ice"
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
          className="fixed inset-x-3 top-16 z-50 max-h-[75dvh] overflow-y-auto overscroll-contain rounded-3xl border border-line bg-white text-left text-ink shadow-card sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-[23rem]"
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

export function NotificationCenter({ initial }: { initial: Feed }) {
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
  return <ActivityList data={data} />;
}
