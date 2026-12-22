"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import type { PublicProfile } from "@/lib/session";
import { SCHEDULES } from "@/lib/plans";

import {
  BoltIcon,
  ClockIcon,
  HardHatIcon,
  HeartIcon,
  MapPinIcon,
  Photo,
  StarIcon,
  UndoIcon,
  VerifiedBadge,
  XIcon,
} from "@/components/ui";
import { buyTimedAction, likeAction } from "../actions";

export function SwipeDeck({
  profiles,
  coins,
  onDecision,
  onUndo,
}: {
  onUndo?: () => void;
  onDecision: (id: string, kind: "like" | "pass" | "super", matched: boolean) => void;
  profiles: PublicProfile[];
  me: { name: string; photo?: string };
  coins: number;
}) {
  const router = useRouter();
  const [photoIdx, setPhotoIdx] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [leaving, setLeaving] = useState<null | "left" | "right" | "up">(null);
  const [toast, setToast] = useState<string | null>(null);

  const [busy, start] = useTransition();
  const preventClick = useRef(false);
  const startPt = useRef({ x: 0, y: 0 });

  const current = profiles[0];
  const next = profiles[1];

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  function act(kind: "like" | "super" | "pass") {
    if (!current || leaving || busy) return;
    const target = current;
    if (kind === "super" && !window.confirm("Send a Super Like for 1 coin?")) {
      setDrag({ x: 0, y: 0, active: false });
      return;
    }
    setLeaving(kind === "pass" ? "left" : kind === "super" ? "up" : "right");
    start(async () => {
      try {
        const res = await likeAction(target.id, kind);
        if (!res.ok) return flash(res.error);
        setPhotoIdx(0);
        onDecision(target.id, kind, !!res.data);
      } catch {
        flash("Could not save. Try again.");
      } finally {
        setLeaving(null);
        setDrag({ x: 0, y: 0, active: false });
      }
    });
  }

  function boost() {
    if (busy || !window.confirm("Spend 3 coins for a 30-minute boost?")) return;
    start(async () => {
      const res = await buyTimedAction("boost_30m");
      if (!res.ok) return flash(res.error);
      flash("You're boosted for 30 minutes.");
      router.refresh();
    });
  }

  const onDown = (e: React.PointerEvent) => {
    preventClick.current = false;
    startPt.current = { x: e.clientX, y: e.clientY };
    setDrag({ x: 0, y: 0, active: true });
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.active) return;
    if (Math.hypot(e.clientX - startPt.current.x, e.clientY - startPt.current.y) > 8) preventClick.current = true;
    setDrag({ x: e.clientX - startPt.current.x, y: e.clientY - startPt.current.y, active: true });
  };
  const onUp = () => {
    if (!drag.active) return;
    if (drag.x > 110) return act("like");
    if (drag.x < -110) return act("pass");
    if (drag.y < -130) return act("super");
    setDrag({ x: 0, y: 0, active: false });
  };

  const transform = leaving
    ? leaving === "left"
      ? "translateX(-140%) rotate(-20deg)"
      : leaving === "right"
        ? "translateX(140%) rotate(20deg)"
        : "translateY(-140%)"
    : `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 18}deg)`;

  if (!current) return null;

  const photos = current.photos.length ? current.photos : [undefined];
  const likeOpacity = Math.min(Math.max(drag.x / 110, 0), 1);
  const passOpacity = Math.min(Math.max(-drag.x / 110, 0), 1);

  return (
    <div className="relative">
      <div className="relative h-[min(64dvh,560px)]">
        {next && (
          <div className="absolute inset-0 scale-[0.94] opacity-60">
            <Photo src={next.photos[0]} name={next.display_name} className="size-full rounded-[2rem]" />
          </div>
        )}
        <div
          className={`absolute inset-0 touch-none ${drag.active ? "" : "transition-transform duration-300 ease-out"}`}
          style={{ transform }}
          onPointerDown={onDown}
          onClickCapture={(e) => {
            if (preventClick.current && e.detail) {
              e.preventDefault();
              e.stopPropagation();
              preventClick.current = false;
            }
          }}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => setDrag({ x: 0, y: 0, active: false })}
        >
          <div className="relative size-full overflow-hidden rounded-[2rem] shadow-card">
            <Photo src={photos[photoIdx]} name={current.display_name} className="size-full" />
            {/* photo pager */}
            <div className="absolute inset-x-4 top-3 flex gap-1">
              {photos.map((_, i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full ${i === photoIdx ? "bg-white" : "bg-white/40"}`}
                />
              ))}
            </div>
            <button
              aria-label="Previous photo"
              className="absolute inset-y-0 left-0 w-1/3"
              onClick={() => setPhotoIdx((i) => Math.max(0, i - 1))}
            />
            <button
              aria-label="Next photo"
              className="absolute inset-y-0 right-0 w-1/3"
              onClick={() => setPhotoIdx((i) => Math.min(photos.length - 1, i + 1))}
            />
            <div className="absolute top-6 left-4 flex flex-wrap gap-1.5">
              {current.trade_verified && <VerifiedBadge trade />}
              {current.is_vip && (
                <span className="rounded-full bg-amber px-2 py-0.5 text-[11px] font-extrabold text-ink">VIP</span>
              )}
            </div>
            <span
              style={{ opacity: likeOpacity }}
              className="absolute top-14 left-6 -rotate-12 rounded-xl border-4 border-sky px-3 py-1 text-3xl font-black text-sky"
            >
              LIKE
            </span>
            <span
              style={{ opacity: passOpacity }}
              className="absolute top-14 right-6 rotate-12 rounded-xl border-4 border-white px-3 py-1 text-3xl font-black text-white"
            >
              PASS
            </span>
            <Link
              href={`/profile/${current.id}`}
              className="bg-photo-fade absolute inset-x-0 bottom-0 block p-5 pt-24 text-white"
            >
              <p className="text-3xl font-extrabold">
                {current.display_name}, {current.age}
              </p>
              {current.trade && (
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-sky">
                  <HardHatIcon className="size-4" /> {current.trade}
                  {current.years_in_trade ? ` · ${current.years_in_trade} yrs` : ""}
                </p>
              )}
              <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-white/80">
                <span className="flex items-center gap-1">
                  <MapPinIcon className="size-3.5" /> {current.city}, {current.state}
                </span>
                {current.schedule && (
                  <span className="flex items-center gap-1">
                    <ClockIcon className="size-3.5" /> {SCHEDULES[current.schedule]}
                  </span>
                )}
              </p>
              {current.bio && <p className="mt-2 line-clamp-2 text-sm text-white/90">{current.bio}</p>}
              <span className="mt-2 inline-block text-xs font-bold text-white/70 underline">
                View full profile
              </span>
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {onUndo && (
          <ActionBtn
            label="Undo last pass"
            onClick={() => {
              if (!busy) onUndo();
            }}
            className="size-12 bg-white text-amber"
          >
            <UndoIcon className="size-5" />
          </ActionBtn>
        )}
        <ActionBtn label="Pass" onClick={() => act("pass")} className="size-16 bg-white text-steel">
          <XIcon className="size-7" />
        </ActionBtn>
        <ActionBtn label="Super like, 1 coin" onClick={() => act("super")} className="size-12 bg-white text-blue">
          <StarIcon className="size-5" />
        </ActionBtn>
        <ActionBtn label="Like" onClick={() => act("like")} className="bg-blue-gradient size-16 text-white">
          <HeartIcon className="size-7" />
        </ActionBtn>
        <ActionBtn label="Boost, 3 coins" onClick={boost} className="size-12 bg-white text-sky">
          <BoltIcon className="size-5" />
        </ActionBtn>
      </div>
      <p className="mt-2 text-center text-xs text-steel">
        Swipe or tap. Super like costs 1 coin, boost 3. You have {coins}.
      </p>

      {toast && (
        <div className="pop-in fixed inset-x-0 bottom-28 z-50 mx-auto w-fit max-w-[90%] rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-card">
          {toast}
        </div>
      )}
    </div>
  );
}

function ActionBtn({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid place-items-center rounded-full shadow-card transition hover:scale-105 active:scale-90 ${className}`}
    >
      {children}
    </button>
  );
}
