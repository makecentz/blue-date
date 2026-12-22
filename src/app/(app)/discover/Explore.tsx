"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { MatchOverlay } from "@/components/MatchOverlay";
import { likeAction, rewindAction } from "../actions";
import { FilterPanel } from "./FilterPanel";
import { SwipeDeck } from "./SwipeDeck";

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
export function Explore({ profiles, me, presets, travel, locationKnown, saved, hasPass }: Props) {
  const [mode, setMode] = useState("Grid");
  const [f, setF] = useState<Search>(travel ? { sort: "distance", radius: "50" } : {});
  const [removed, setRemoved] = useState<string[]>([]);
  const [newPass, setPassed] = useState(false);
  const passed = hasPass || newPass;
  const [message, setMessage] = useState("");
  const [match, setMatch] = useState<Person | null>(null);
  const [busy, start] = useTransition();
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
  const remove = (id: string) => setRemoved((prev) => [...prev, id]);
  function act(p: Person, kind: "like" | "super" | "pass") {
    if (busy) return;
    setMessage("");
    start(async () => {
      try {
        const result = await likeAction(p.id, kind);
        if (!result.ok) return setMessage(result.error);
        if (kind === "pass") setPassed(true);
        else if (result.data) setMatch(p);
        remove(p.id);
      } catch {
        setMessage("Couldn’t save. Please try again.");
      }
    });
  }
  function undo() {
    if (!passed || busy) return;
    if (!me.paid && !window.confirm("Spend 1 coin to bring back the last person you passed?")) return;
    start(async () => {
      const r = await rewindAction();
      if (!r.ok) return setMessage(r.error);
      setPassed(false);
      setRemoved((prev) => prev.filter((id) => id !== r.data));
      apply({});
      router.refresh();
    });
  }
  const note = info[category as keyof typeof categories];
  const list = mode === "List";
  return (
    <section className="@container min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto flex rounded-xl border border-line bg-white p-1">
          {(
            [
              ["Grid", SquaresFourIcon],
              ["List", ListBulletsIcon],
              ["Swipe", CardsIcon],
            ] as const
          )
            .filter(([name]) => !saved || name !== "Swipe")
            .map(([name, Icon]) => (
              <button
                key={name}
                aria-label={name + " view"}
                aria-pressed={mode === name}
                onClick={() => setMode(name)}
                title={name + " view"}
                className={
                  "flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] font-bold " +
                  (mode === name ? "bg-ice text-blue" : "text-steel hover:bg-mist")
                }
              >
                <Icon size={19} weight={mode === name ? "fill" : "regular"} />
                <span className="hidden @lg:inline">{name}</span>
              </button>
            ))}
        </div>
        {!saved && passed && (
          <button
            className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-xs font-bold text-steel hover:text-blue"
            disabled={busy}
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
          className="flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-[13px] font-bold hover:text-blue"
        >
          <SlidersHorizontalIcon size={18} />
          Filters {filterCount || ""}
        </button>
      </div>
      <div className="my-4 flex flex-wrap gap-2">
        {Object.entries(categories)
          .slice(0, 4)
          .map(([k, v]) => (
            <button
              className={
                "rounded-full border px-3.5 py-2 text-xs font-bold " +
                (k === category
                  ? "border-blue bg-blue text-white"
                  : "border-line bg-white text-steel hover:text-blue")
              }
              onClick={() => changeCategory(k)}
              key={k}
            >
              {v}
            </button>
          ))}
        <label className="relative flex items-center rounded-full border border-line bg-white text-xs font-bold text-blue">
          <select
            className="max-w-40 appearance-none rounded-full py-2 pr-7 pl-3"
            aria-label="More discovery categories"
            value={Object.keys(categories).slice(4).includes(category) ? category : ""}
            onChange={(e) => changeCategory(e.target.value || "all")}
          >
            <option value="">More</option>
            {Object.entries(categories)
              .slice(4)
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
        <p role="alert" className="mb-4 rounded-xl bg-ice p-3 text-sm font-bold">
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
        <div className="mx-auto max-w-md overflow-clip px-1 pb-5">
          <SwipeDeck
            key={found.map((p) => p.id).join(",")}
            profiles={found}
            me={me}
            coins={me.coins}
            onUndo={passed && !busy ? undo : undefined}
            onDecision={(id, kind, matched) => {
              remove(id);
              if (kind === "pass") setPassed(true);
              if (matched && kind !== "pass") setMatch(found.find((p) => p.id === id) ?? null);
            }}
          />
        </div>
      ) : (
        <>
          <div className={list ? "space-y-3" : "grid gap-4 @md:grid-cols-2 @3xl:grid-cols-3"}>
            {found.slice(0, limit).map((p) => (
              <article
                key={p.id}
                className={
                  "relative min-w-0 overflow-hidden rounded-[20px] border border-line bg-white transition hover:shadow-card " +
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
                          disabled={busy}
                          aria-label={"Pass " + p.display_name}
                          className="grid size-10 place-items-center rounded-full border border-line text-steel hover:bg-mist"
                          onClick={() => act(p, "pass")}
                        >
                          <XIcon size={18} weight="bold" />
                        </button>
                        <button
                          disabled={busy}
                          title="Super like, 1 coin"
                          aria-label="Super like, 1 coin"
                          className="grid size-10 place-items-center rounded-full border border-line text-amber hover:bg-mist"
                          onClick={() => {
                            if (window.confirm("Send a Super Like for 1 coin?")) act(p, "super");
                          }}
                        >
                          <StarIcon size={19} weight="fill" />
                        </button>
                        <button
                          disabled={busy}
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
          them={{ name: match.display_name, photo: match.photos[0] }}
          onClose={() => setMatch(null)}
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
      <section className="relative isolate overflow-hidden rounded-3xl border border-line bg-ice px-6 py-8 @lg:px-9 @lg:py-12">
        <div className="relative z-10 max-w-sm @2xl:w-[56%]">
          <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-white text-blue shadow-soft">
            {saved ? <BookmarkSimpleIcon size={25} /> : <CoffeeIcon size={27} weight="duotone" />}
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight @lg:text-3xl">
            {filtered ? "No one fits these filters" : saved ? "Save a profile for later" : "You’re all caught up"}
          </h2>
          <p className="mt-3 text-sm leading-6 text-steel">
            {filtered
              ? "Try a wider age range, a different time, or a larger search area."
              : saved
                ? "Tap the bookmark on a profile in Discover to find it here."
                : "There’s no one new in your current preferences. Try another search or give your profile a little more personality."}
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
        </div>
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 hidden w-[43%] bg-[url(/meet.svg)] bg-contain bg-right-bottom bg-no-repeat @2xl:block"
        />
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
          const cls = "min-w-0 rounded-2xl border border-line bg-white p-5 text-left hover:border-blue";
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
