"use client";
import Link from "next/link";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  ClockIcon,
  HeartIcon,
  LightningIcon,
  MapPinIcon,
  SealCheckIcon,
  StarIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Photo, VerifiedBadge } from "@/components/ui";
import { Favorite } from "@/components/Favorite";
import type { Person } from "@/lib/discovery";
import { SCHEDULES } from "@/lib/plans";
import { swipeDecision, swipeThreshold, type Decision } from "./swipe";

export type CardProfile = Pick<Person,
  "id" | "display_name" | "age" | "photos" | "city" | "state" | "distance" | "favorite" |
  "trade" | "trade_verified" | "id_verified" | "schedule" | "details" | "shared" |
  "online" | "available" | "fresh" | "is_vip"
>;

type Props = {
  profiles: CardProfile[];
  busy: boolean;
  leaving: Decision | null;
} & (
  | {
      demo: true;
      onDecision: (kind: "like" | "pass") => void;
      onUndo?: never;
      onBoost?: never;
      paid?: never;
    }
  | {
      demo?: false;
      onDecision: (kind: Decision) => void;
      onUndo?: () => void;
      onBoost: () => void;
      paid: boolean;
    }
);

export function SwipeDeck({ demo, profiles, onDecision, onUndo, onBoost, busy, leaving, paid }: Props) {
  const [current, next] = profiles;
  if (!current) return null;
  return (
    <section
      aria-label={demo ? "Practice swiping on sample profiles" : "Swipe profiles"}
      aria-describedby="swipe-help"
      aria-keyshortcuts="ArrowLeft ArrowRight"
      className="mx-auto max-w-md rounded-[28px] focus-visible:outline-offset-2"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || busy) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        onDecision(event.key === "ArrowRight" ? "like" : "pass");
      }}
    >
      <span role="status" className="sr-only">
        {busy ? (demo ? "Next demo profile" : "Saving your choice") : current.display_name + ", " + current.age + ". " + profiles.length + " left."}
      </span>
      <div className={"relative isolate " + (demo ? "h-[clamp(350px,calc(100dvh-18rem),560px)]" : "h-[clamp(350px,calc(100dvh-22.5rem),560px)]")}>
        {next && (
          <div aria-hidden className="absolute inset-0 scale-[0.94] opacity-65">
            <Photo src={next.photos[0]} name={next.display_name} className="size-full rounded-[28px]" />
          </div>
        )}
        <SwipeCard demo={demo} key={current.id} person={current} busy={busy} leaving={leaving} onDecision={onDecision} />
      </div>
      <div className="relative z-10 -mt-7 flex items-center justify-center gap-2 @sm:gap-4">
        {!demo && (
          <ActionBtn
            label={paid ? "Undo last pass" : "Undo last pass, 1 coin"}
            disabled={busy || !onUndo}
            onClick={onUndo}
            className="size-11 bg-white text-amber"
          >
            <ArrowCounterClockwiseIcon size={21} weight="bold" />
          </ActionBtn>
        )}
        <ActionBtn
          label="Pass"
          disabled={busy}
          onClick={() => onDecision("pass")}
          className="size-15 bg-white text-rose-500"
        >
          <XIcon size={29} weight="bold" />
        </ActionBtn>
        {!demo && (
          <ActionBtn
            label="Super like, 1 coin"
            disabled={busy}
            onClick={() => onDecision("super")}
            className="size-12 bg-white text-blue"
          >
            <StarIcon size={23} weight="fill" />
          </ActionBtn>
        )}
        <ActionBtn
          label="Like"
          disabled={busy}
          onClick={() => onDecision("like")}
          className="size-16 bg-linear-to-br from-[#559eff] via-[#215aff] to-[#1039c3] text-white ring-4 ring-white/90"
        >
          <HeartIcon size={30} weight="fill" />
        </ActionBtn>
        {!demo && (
          <ActionBtn label="Boost, 3 coins" disabled={busy} onClick={onBoost} className="size-11 bg-white text-blue">
            <LightningIcon size={22} weight="fill" />
          </ActionBtn>
        )}
      </div>
      <div id="swipe-help" className="mt-4 flex items-center justify-center gap-3 text-xs font-bold text-steel">
        <span className="flex items-center gap-1"><ArrowLeftIcon size={16} weight="bold" /> Left to pass</span>
        <span aria-hidden className="h-3 w-px bg-line" />
        <span className="flex items-center gap-1 text-blue">Right to like <ArrowRightIcon size={16} weight="bold" /></span>
        <span className="sr-only">Or use the left and right arrow keys.</span>
      </div>
    </section>
  );
}

type Start = { x: number; y: number; pointer: number; width: number };

function SwipeCard({ person, busy, leaving, onDecision, demo }: Pick<Props, "busy" | "leaving" | "onDecision" | "demo"> & { person: CardProfile }) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [offset, setOffset] = useState(0);
  const [stamp, setStamp] = useState(0);
  const start = useRef<Start | null>(null);
  const preventClick = useRef(false);

  function onDown(e: PointerEvent<HTMLDivElement>) {
    if (busy || e.button !== 0 || !e.isPrimary || start.current) return;
    preventClick.current = false;
    start.current = { x: e.clientX, y: e.clientY, pointer: e.pointerId, width: e.currentTarget.offsetWidth };
    // Keep taps on the original link or photo control while tracking drags outside the card.
    (e.target as Element).setPointerCapture(e.pointerId);
  }

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const origin = start.current;
    if (!origin || e.pointerId !== origin.pointer || busy) return;
    const x = e.clientX - origin.x;
    const y = e.clientY - origin.y;
    if (!preventClick.current && Math.hypot(x, y) < 8) return;
    preventClick.current = true;
    if (Math.abs(x) < Math.abs(y)) {
      onCancel(e);
      return;
    }
    setOffset(x);
    setStamp(x / swipeThreshold(origin.width));
  }

  function onCancel(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== start.current?.pointer) return;
    start.current = null;
    setOffset(0);
    setStamp(0);
  }

  function onUp(e: PointerEvent<HTMLDivElement>) {
    const origin = start.current;
    if (!origin || e.pointerId !== origin.pointer) return;
    // Read the release itself so fast swipes don't depend on a React render between pointer events.
    const dx = e.clientX - origin.x;
    const dy = e.clientY - origin.y;
    if (Math.hypot(dx, dy) >= 8) preventClick.current = true;
    onCancel(e);
    const choice = swipeDecision(dx, dy, origin.width);
    if (!busy && choice) onDecision(choice);
  }

  const move = leaving
    ? leaving === "pass"
      ? "translateX(-125%) rotate(-15deg)"
      : leaving === "like"
        ? "translateX(125%) rotate(15deg)"
        : "translateY(-125%)"
    : `translateX(${offset}px) rotate(${offset / 24}deg)`;
  const photos = person.photos.length ? person.photos : [undefined];
  const occupation = person.details?.occupation || person.trade;
  const schedule = person.schedule && SCHEDULES[person.schedule];
  const captionClass = "absolute inset-x-0 bottom-0 block bg-linear-to-t from-[#051534]/85 via-[#051534]/60 to-transparent px-5 pt-10 pb-12 text-white focus-visible:-outline-offset-4";
  const caption = (
    <>
      <div className="flex items-center gap-2">
        <h2 className="flex min-w-0 items-center gap-1.5 text-3xl font-extrabold tracking-tight">
          <span className="truncate">{person.display_name}, {person.age}</span>
          {person.id_verified && (
            <SealCheckIcon aria-label="ID verified" size={23} weight="fill" className="shrink-0 text-[#73c3ff]" />
          )}
        </h2>
        {!demo && (
          <span className="ml-auto grid size-9 shrink-0 place-items-center rounded-full border border-white/40 bg-white/15 backdrop-blur">
            <ArrowUpRightIcon weight="bold" size={19} /><span className="sr-only">View full profile</span>
          </span>
        )}
      </div>
      {occupation && <p className="mt-1 truncate text-sm font-semibold text-white/90">{occupation}</p>}
      <p className="mt-1 flex items-center gap-1.5 text-sm text-white/90">
        <MapPinIcon size={15} className="shrink-0" />
        <span className="truncate">{person.city}, {person.state}</span>
        {person.distance !== null && person.distance > 0 && <span className="shrink-0">· ~{person.distance} mi</span>}
      </p>
      {(person.shared[0] || schedule) && (
        <p className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-3 py-2 text-xs font-bold text-white backdrop-blur">
          <ClockIcon size={16} weight="bold" className="shrink-0" />
          <span className="truncate">{person.shared[0] ? "Both free · " + person.shared[0] : schedule}</span>
        </p>
      )}
    </>
  );

  return (
    <div
      className={"absolute inset-0 touch-pan-y touch-pinch-zoom select-none " +
        (offset ? "cursor-grabbing" : "cursor-grab motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out")}
      style={{ transform: move }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onLostPointerCapture={onCancel}
      onDragStart={(event) => event.preventDefault()}
      onClickCapture={(event) => {
        if (busy || (preventClick.current && event.detail !== 0)) {
          event.preventDefault();
          event.stopPropagation();
        }
        preventClick.current = false;
      }}
    >
      <div className="relative size-full overflow-hidden rounded-[28px] shadow-[0_12px_28px_-10px_#0c327544]">
        <Photo src={photos[photoIdx]} name={person.display_name} className="size-full [&_img]:object-[50%_35%]" />
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#041235] via-[#041235]/20 via-50% to-[#041235]/15" />
        {photos.length > 1 && (
          <>
            <div aria-hidden className="absolute inset-x-4 top-3 flex gap-1">
              {photos.map((_, i) => (
                <span key={i} className={"h-1 flex-1 rounded-full " + (i === photoIdx ? "bg-white" : "bg-white/45")} />
              ))}
            </div>
            <span className="sr-only" aria-live="polite">Photo {photoIdx + 1} of {photos.length}</span>
            <button
              aria-label="Previous photo"
              className="absolute inset-y-0 left-0 w-1/2 focus-visible:-outline-offset-4"
              onClick={() => setPhotoIdx((i) => (i + photos.length - 1) % photos.length)}
            />
            <button
              aria-label="Next photo"
              className="absolute inset-y-0 right-0 w-1/2 focus-visible:-outline-offset-4"
              onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
            />
          </>
        )}
        <div className="pointer-events-none absolute inset-x-4 top-6 flex flex-wrap items-center gap-1.5 pr-11">
          {(person.online || person.available || person.fresh) && (
            <span className="flex items-center gap-1.5 rounded-full bg-[#041235]/65 px-3 py-1.5 text-xs font-bold text-white">
              {(person.online || person.available) && <span className="size-2 rounded-full bg-emerald-400" />}
              {person.available ? "Free now" : person.online ? "Online" : "New"}
            </span>
          )}
          {person.trade_verified && <VerifiedBadge trade />}
          {person.is_vip && <span className="rounded-full bg-amber px-2 py-1 text-xs font-extrabold text-[#041235]">VIP</span>}
        </div>
        {!demo && (
          <div
            className="absolute top-6 right-4 z-10"
            onPointerDown={(event) => {
              preventClick.current = false;
              event.stopPropagation();
            }}
          >
            <Favorite id={person.id} initial={person.favorite} />
          </div>
        )}
        {demo ? (
          <div className={captionClass}>{caption}</div>
        ) : (
          <Link href={"/profile/" + person.id} className={captionClass}>{caption}</Link>
        )}
        {stamp !== 0 && (
          <span
            aria-hidden
            style={{ opacity: Math.min(Math.abs(stamp), 1) }}
            className={"pointer-events-none absolute top-1/4 rounded-2xl border-[3px] border-white px-4 py-1 text-2xl font-extrabold tracking-wide text-white shadow-lg " +
              (stamp > 0 ? "left-6 -rotate-12 bg-[#215aff]" : "right-6 rotate-12 bg-[#c93758]")}
          >
            {stamp > 0 ? "LIKE" : "PASS"}
          </span>
        )}
      </div>
    </div>
  );
}

function ActionBtn({ label, onClick, disabled, className, children }: {
  label: string;
  onClick?: () => void;
  disabled: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={"grid shrink-0 place-items-center rounded-full shadow-[0_8px_20px_-5px_#0c327542] transition hover:enabled:scale-105 active:scale-90 disabled:grayscale [&:disabled>svg]:opacity-40 " + className}
    >
      {children}
    </button>
  );
}
