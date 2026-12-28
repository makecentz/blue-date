"use client";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { HeartArt } from "@/components/MemberTitle";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SquaresFourIcon,
  ListBulletsIcon,
  CardsIcon,
  SlidersHorizontalIcon,
  ArrowCounterClockwiseIcon,
  HeartIcon,
  StarIcon,
  SealCheckIcon,
  XIcon,
  MapPinIcon,
  CoffeeIcon,
  CaretDownIcon,
  ArrowRightIcon,
  CalendarDotsIcon,
  UserPlusIcon,
  SparkleIcon,
  ClockIcon,
  BookmarkSimpleIcon,
} from "@phosphor-icons/react";
import { categories, refine, type Search, type Person, type SearchPreset } from "@/lib/discovery";
import { Photo, btn } from "@/components/ui";
import { Favorite } from "@/components/Favorite";
import { tellIPhone } from "@/lib/iphone";
import { MatchOverlay } from "@/components/MatchOverlay";
import { likeAction, rewindAction } from "../actions";
import { FilterPanel } from "./FilterPanel";
import { SwipeDeck } from "./SwipeDeck";
import { discoveryView, isMutualMatch, type Decision, type View } from "./swipe";

// The practice deck and its example photos are loaded only on the local dev server.
const SwipeDemo = process.env.NODE_ENV === "development" ? dynamic(() => import("./demo/SwipeDemo")) : null;

type Props = {
  profiles: Person[];
  me: {
    id: string;
    name: string;
    photo?: string;
    coins: number;
    paid: boolean;
    mine: string[];
    genders: string[];
  };
  travel: boolean;
  presets: SearchPreset[];
  locationKnown: boolean;
  saved: boolean;
  hasPass: boolean;
};
const info: Partial<Record<keyof typeof categories, string>> = {
  near: "Within about 50 miles, using city centers.",
  online: "Members who share activity and checked in during the last three minutes.",
  open: "Members who marked themselves free in the last four hours.",
  active: "Members who shared activity in the last 24 hours.",
  new: "Members who joined in the last seven days.",
  weekend: "You share at least one weekend time slot.",
  overlap: "Your weekly availability overlaps.",
  lunch: "You both marked the same afternoon free. Ask about lunch.",
  compatible:
    "Fit compares availability (35), goals (25), interests (20), shift (10) and family plans (10). Shared time adds a bonus. At least two signals are required. This isn’t a prediction.",
};
const mobileQuery = "(max-width: 767px)";

function watchLayout(onChange: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useView(saved: boolean) {
  const [chosen, choose] = useState<View | null>(null);
  const preferenceKey = saved ? "blue-date-favorites-view" : "blue-date-discover-view";
  const defaultView = useSyncExternalStore(
    watchLayout,
    () => {
      let preferred = null;
      try {
        preferred = window.localStorage.getItem(preferenceKey);
      } catch {
        // Private browsing can disable storage.
      }
      return discoveryView(saved, window.matchMedia(mobileQuery).matches, preferred);
    },
    () => discoveryView(saved, false, null),
  );
  function setMode(view: View) {
    choose(view);
    try {
      window.localStorage.setItem(preferenceKey, view);
    } catch {
      // Retain the choice for this visit.
    }
  }
  return [chosen ?? defaultView, setMode] as const;
}

export function Explore({ profiles, me, presets, travel, locationKnown, saved, hasPass }: Props) {
  const [mode, setMode] = useView(saved);
  const [leaving, setLeaving] = useState<Decision | null>(null);
  const [f, setF] = useState<Search>(travel ? { sort: "distance", radius: "50" } : {});
  const [removed, setRemoved] = useState<string[]>([]);
  const [newPass, setPassed] = useState(false);
  const passed = hasPass || newPass;
  const [message, setMessage] = useState("");
  const [match, setMatch] = useState<Person | null>(null);
  const [busy, start] = useTransition();
  const locked = busy || !!leaving || !!match;
  const [limit, setLimit] = useState(12);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const found = refine(
    profiles.filter((p) => !removed.includes(p.id)),
    f,
    me.mine,
    me.paid,
  );
  function apply(s: Search) {
    setF(s);
    setLimit(12);
    setMessage("");
  }
  const filterCount = Object.keys(f).filter((k) => k !== "category").length;
  const category = f.category || "all";
  const changeCategory = (k: string) => apply({ ...f, category: k });
  const open = () => dialog.current?.showModal();
  const params = useSearchParams();
  useEffect(() => {
    if (!saved && params.get("filters") === "open") {
      dialog.current?.showModal();
      const url = new URL(window.location.href);
      url.searchParams.delete("filters");
      window.history.replaceState(null, "", url);
    }
  }, [params, saved]);
  const remove = (id: string) => setRemoved((prev) => [...prev, id]);
  function act(p: Person, kind: Decision) {
    if (busy || leaving || match) return;
    if (kind === "super" && !window.confirm("Send a Super Like for 1 coin?")) return;
    setMessage("");
    setLeaving(kind);
    tellIPhone({ type: "haptic", style: "tap" });
    start(async () => {
      try {
        const result = await likeAction(p.id, kind);
        if (!result.ok) return setMessage(result.error);
        if (kind === "pass") setPassed(true);
        if (isMutualMatch(kind, result.data)) setMatch(p);
        remove(p.id);
      } catch {
        setMessage("Couldn’t confirm your choice. Refresh to check before trying again.");
      } finally {
        setLeaving(null);
      }
    });
  }
  function undo() {
    if (!passed || busy || leaving || match) return;
    if (!me.paid && !window.confirm("Spend 1 coin to bring back the last person you passed?")) return;
    start(async () => {
      try {
        const r = await rewindAction();
        if (!r.ok) return setMessage(r.error);
        setPassed(false);
        setRemoved((prev) => prev.filter((id) => id !== r.data));
        apply({});
        router.refresh();
      } catch {
        setMessage("Couldn’t confirm the undo. Refresh to check before trying again.");
      }
    });
  }
  function boost() {
    if (!locked) router.push("/account/boost");
  }
  const note = info[category as keyof typeof categories];
  const list = mode === "List";
  return (
    <section className="@container min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <div className="member-tabs mr-auto grid-flow-col auto-cols-auto gap-0.5">
          {(
            [
              ["Swipe", CardsIcon],
              ["Grid", SquaresFourIcon],
              ["List", ListBulletsIcon],
            ] as const
          )
            .filter(([name]) => !saved || name !== "Swipe")
            .map(([name, Icon]) => (
              <button
                key={name}
                aria-label={name + " view"}
                aria-pressed={mode === name}
                disabled={locked}
                onClick={() => setMode(name)}
                title={name + " view"}
                className={
                  "flex min-w-10 items-center justify-center gap-1.5 px-2.5 text-[13px] font-bold " +
                  (mode === name ? "text-white" : "text-steel")
                }
              >
                <Icon size={19} weight={mode === name ? "fill" : "regular"} />
                <span className={name === "Swipe" ? "" : "hidden @xl:inline"}>{name}</span>
              </button>
            ))}
        </div>
        {!saved && passed && (mode !== "Swipe" || !found.length) && (
          <button
            className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-xs font-bold text-steel hover:text-blue"
            disabled={locked}
            title={me.paid ? "Undo last pass" : "Undo last pass for 1 coin"}
            aria-label="Undo last pass"
            onClick={undo}
          >
            <ArrowCounterClockwiseIcon size={19} />
            <span className="hidden @xl:inline">Second chance{!me.paid ? " · 1 coin" : ""}</span>
          </button>
        )}
        <button
          onClick={open}
          disabled={locked}
          className="member-action flex min-h-11 items-center gap-2 border border-line bg-white px-4 py-3 text-[13px] font-bold hover:text-blue"
          aria-label={filterCount ? "Filters, " + filterCount + " active" : "Filters"}
        >
          <SlidersHorizontalIcon size={18} />
          <span className="max-[360px]:hidden">Filters</span>{filterCount || ""}
        </button>
      </div>
      <div className="my-2.5 flex flex-wrap gap-2 sm:my-4">
        {Object.entries(categories)
          .slice(0, 2)
          .map(([k, v]) => (
            <button
              className={
                "min-h-10 rounded-full border px-3.5 py-2 text-xs font-bold " +
                (k === category
                  ? "border-transparent bg-blue text-white shadow-soft"
                  : "border-line bg-white text-steel hover:text-blue")
              }
              disabled={locked}
              aria-pressed={k === category}
              onClick={() => changeCategory(k)}
              key={k}
            >
              {v}
            </button>
          ))}
        <label className={"relative flex min-h-10 min-w-0 items-center rounded-full border text-xs font-bold text-blue " +
          (Object.keys(categories).slice(2).includes(category) ? "border-transparent bg-ice ring-1 ring-blue/30" : "border-line bg-white")}>
          <select
            disabled={locked}
            className="min-h-10 max-w-32 cursor-pointer appearance-none truncate rounded-full py-2 pr-7 pl-3"
            aria-label="More discovery categories"
            value={Object.keys(categories).slice(2).includes(category) ? category : ""}
            onChange={(e) => changeCategory(e.target.value || "all")}
          >
            <option value="">More</option>
            {Object.entries(categories)
              .slice(2)
              .map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
          </select>
          <CaretDownIcon className="pointer-events-none absolute right-2" weight="bold" />
        </label>
      </div>
      {!locationKnown && (
        <p className="mb-3 text-sm text-steel">
          We couldn’t locate this city. Choose a nearby city to use distance filters.
        </p>
      )}
      {note && <p className="mb-4 text-sm text-steel">{note}</p>}
      {message && (
        <p role="alert" className="mb-4 rounded-xl border border-line bg-ice p-3 text-sm font-bold">
          {message}{" "}
          <button onClick={() => setMessage("")} className="underline">
            Dismiss
          </button>
        </p>
      )}
      <FilterPanel
        f={f}
        apply={apply}
        dialog={dialog}
        paid={me.paid}
        genders={me.genders}
        presets={presets}
        saved={saved}
      />
      {!found.length ? (
        <Empty
          saved={saved}
          filtered={filterCount > 0 || category !== "all"}
          reset={() => apply({})}
          open={open}
        />
      ) : mode === "Swipe" ? (
        <div className="-mx-4 overflow-clip px-4 pt-1 pb-2">
          <SwipeDeck
            profiles={found}
            paid={me.paid}
            busy={locked}
            leaving={leaving}
            onUndo={passed ? undo : undefined}
            onDecision={(kind) => act(found[0], kind)}
            onBoost={boost}
          />
        </div>
      ) : (
        <>
          <div className={list ? "space-y-3" : "grid gap-4 @md:grid-cols-2 @3xl:grid-cols-3"}>
            {found.slice(0, limit).map((p) => (
              <article
                key={p.id}
                className={
                  "relative min-w-0 overflow-hidden rounded-[26px] border border-line bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-soft " +
                  (list ? "grid grid-cols-[30%_minmax(0,1fr)]" : "flex flex-col")
                }
              >
                <Link
                  href={"/profile/" + p.id}
                  className={"relative block overflow-hidden " + (list ? "min-h-44" : "aspect-[6/7]")}
                >
                  <Photo
                    src={p.photos[0]}
                    name={p.display_name}
                    className="absolute inset-0 size-full transition-transform duration-500 hover:scale-105"
                  />
                  {(p.online || p.available || p.fresh) && (
                    <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white">
                      {(p.available || p.online) && <span className="size-2 rounded-full bg-green-400" />}
                      {p.available ? "Free now" : p.online ? "Online" : "New"}
                    </span>
                  )}
                </Link>
                <div className="absolute top-2 right-2">
                  <Favorite id={p.id} initial={p.favorite} onRemove={saved ? () => remove(p.id) : undefined} />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <Link href={"/profile/" + p.id} className={"block hover:text-blue " + (list ? "pr-9" : "")}>
                    <h2 className="flex flex-wrap items-center gap-1.5 text-lg font-extrabold tracking-tight [overflow-wrap:anywhere]">
                      {p.display_name}, {p.age}
                      {p.id_verified && (
                        <SealCheckIcon aria-label="ID verified" weight="fill" size={21} className="text-blue" />
                      )}
                    </h2>
                    <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-steel">
                      <MapPinIcon className="shrink-0" size={15} />
                      {p.city}, {p.state}
                      {p.distance !== null && p.distance > 0 ? " · ~" + p.distance + " mi" : ""}
                    </p>
                    <p className="mt-2 truncate text-sm font-semibold">
                      {p.details?.occupation || p.trade}
                      {p.trade_verified ? " · Trade verified" : ""}
                    </p>
                    {list && <p className="mt-2 line-clamp-2 text-sm text-steel">{p.bio}</p>}
                  </Link>
                  {p.shared.length > 0 && (
                    <span className="mt-2 flex items-center gap-1 text-xs font-semibold text-blue">
                      <ClockIcon size={15} />
                      {p.shared[0]}
                    </span>
                  )}
                  {p.score !== null && (
                    <details className="mt-3 text-xs">
                      <summary className="inline-flex items-center gap-1 rounded-lg bg-ice px-2 py-1.5 font-bold text-blue">
                        {p.score}% fit <CaretDownIcon />
                      </summary>
                      <p className="mt-2 leading-5 text-steel">
                        {p.reasons.join(" · ") || "No shared answers yet."} {info.compatible}
                      </p>
                    </details>
                  )}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                    {saved ? (
                      <Link href={"/profile/" + p.id} className="text-sm font-extrabold text-blue">
                        View profile
                      </Link>
                    ) : (
                      <>
                        <button
                          disabled={locked}
                          aria-label={"Pass " + p.display_name}
                          className="grid size-10 place-items-center rounded-full border border-line text-steel hover:bg-mist"
                          onClick={() => act(p, "pass")}
                        >
                          <XIcon size={18} weight="bold" />
                        </button>
                        <button
                          disabled={locked}
                          title="Super like, 1 coin"
                          aria-label="Super like, 1 coin"
                          className="grid size-10 place-items-center rounded-full border border-line text-amber hover:bg-mist"
                          onClick={() => act(p, "super")}
                        >
                          <StarIcon size={19} weight="fill" />
                        </button>
                        <button
                          disabled={locked}
                          className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-blue px-3 text-sm font-bold text-white hover:bg-blue-600"
                          onClick={() => act(p, "like")}
                        >
                          <HeartIcon weight="fill" size={18} />
                          Like
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
          {found.length > limit && (
            <button className={btn.outline + " mt-5"} onClick={() => setLimit((n) => n + 12)}>
              Show more
            </button>
          )}
        </>
      )}
      {match && (
        <MatchOverlay
          me={me}
          them={{ id: match.id, name: match.display_name, photo: match.photos[0], shared: match.shared[0] }}
          onClose={() => {
            setMatch(null);
            router.refresh();
          }}
        />
      )}
    </section>
  );
}

function Empty({
  saved,
  filtered,
  reset,
  open,
}: {
  saved: boolean;
  filtered: boolean;
  reset: () => void;
  open: () => void;
}) {
  const [copied, setCopied] = useState("");
  const [practice, setPractice] = useState(false);
  async function invite() {
    try {
      await navigator.clipboard.writeText(location.origin + "/login?mode=signup");
      setCopied("Invite link copied");
    } catch {
      setCopied(location.origin + "/login?mode=signup");
    }
  }
  return (
    <>
      <section className="member-orbits relative isolate overflow-hidden rounded-[30px] border border-line px-5 py-7 shadow-card @lg:px-9 @lg:py-11">
        <div className="relative z-10 max-w-md @2xl:w-[61%]">
          <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-white text-blue shadow-soft">
            {saved ? <BookmarkSimpleIcon size={25} /> : <CoffeeIcon size={27} weight="duotone" />}
          </div>
          <h2 className="text-2xl font-extrabold tracking-[-.04em] @lg:text-3xl">
            {filtered ? "No one fits these filters" : saved ? "Save a profile for later" : "You’re all caught up"}
          </h2>
          <p className="mt-3 text-sm leading-6 text-steel">
            {filtered
              ? "Try a wider age range, a different time, or a larger search area."
              : saved
                ? "Tap the bookmark on a profile in Discover to find it here."
                : "When someone new appears, swipe left to pass or right to like. If you both like each other, it’s a match."}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {saved && !filtered ? (
              <Link className={btn.primary} href="/discover">
                Browse profiles
              </Link>
            ) : filtered ? (
              <button className={btn.primary} onClick={reset}>
                Clear filters
              </button>
            ) : (
              <Link className={btn.primary} href="/account/edit">
                Edit preferences
              </Link>
            )}
            <button className={btn.white} onClick={open}>
              Filters
            </button>
          </div>
          {SwipeDemo && !saved && !filtered && (
            <>
              <button
                type="button"
                onClick={() => setPractice(true)}
                className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-blue hover:underline"
              >
                <CardsIcon size={19} weight="duotone" />
                Try demo swipes
              </button>
              {practice && <SwipeDemo onExit={() => setPractice(false)} />}
            </>
          )}
        </div>
        <HeartArt className="absolute top-5 right-6 w-14 rotate-6 drop-shadow-lg @2xl:top-1/2 @2xl:right-[8%] @2xl:w-[26%] @2xl:-translate-y-1/2 @2xl:drop-shadow-xl" />
      </section>
      <h2 className="mt-8 mb-4 text-xl font-extrabold tracking-tight">While you’re here</h2>
      <div className="grid gap-3 @xl:grid-cols-3">
        {(
          [
            ["/events", "Local events", "Meet people in person", CalendarDotsIcon],
            ["/assistant", "Starter ideas", "Find an opening line", SparkleIcon],
            ["", "Invite a friend", "Copy a signup link", UserPlusIcon],
          ] as const
        ).map(([url, title, description, Icon]) => {
          const content = (
            <>
              <div className="flex items-center justify-between text-blue">
                <Icon size={26} weight="duotone" />
                <ArrowRightIcon />
              </div>
              <p className="mt-4 font-extrabold">{title}</p>
              <p className="mt-1 text-[13px] text-steel [overflow-wrap:anywhere]">
                {url ? description : copied || description}
              </p>
            </>
          );
          const cls = "min-w-0 rounded-3xl border border-line bg-white p-5 text-left shadow-card transition hover:-translate-y-1 hover:border-blue/40";
          return url ? (
            <Link className={cls} key={title} href={url}>
              {content}
            </Link>
          ) : (
            <button key={title} className={cls} onClick={invite}>
              {content}
            </button>
          );
        })}
      </div>
    </>
  );
}
