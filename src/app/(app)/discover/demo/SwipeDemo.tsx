"use client";
import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { ArrowCounterClockwiseIcon, CardsIcon, XIcon } from "@phosphor-icons/react";
import { MatchOverlay } from "@/components/MatchOverlay";
import { SwipeDeck, type CardProfile } from "../SwipeDeck";
import maya from "./maya.webp";
import zoe from "./zoe.webp";
import claire from "./claire.webp";
import miles from "./miles.webp";

// Fictional examples live outside the discovery results and never reach a server action.
const sample = {
  city: "Philadelphia", state: "PA", distance: null, details: null,
  favorite: false, trade_verified: false, id_verified: false, schedule: null,
  online: false, available: false, fresh: false, is_vip: false,
};
const profiles: CardProfile[] = [
  { ...sample, id: "demo-maya", display_name: "Maya", age: 30, trade: "Electrician", photos: [maya.src], shared: ["Weekend mornings"] },
  { ...sample, id: "demo-zoe", display_name: "Zoe", age: 28, trade: "Chef", photos: [zoe.src], shared: ["Weekday afternoons"] },
  { ...sample, id: "demo-claire", display_name: "Claire", age: 32, trade: "Architect", photos: [claire.src], shared: ["Weekend evenings"] },
];

export default function SwipeDemo({ onExit }: { onExit: () => void }) {
  // Load every bundled portrait on entry. A swipe never needs to request a profile or photo.
  for (const image of [maya, zoe, claire, miles]) preload(image.src, { as: "image" });
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<"pass" | "like" | null>(null);
  const [match, setMatch] = useState(false);
  const current = profiles[index];

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => {
      setMatch(leaving === "like" && current.id === "demo-maya");
      setIndex((i) => i + 1);
      setLeaving(null);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [leaving, current]);

  return (
    <dialog
      ref={dialog}
      onCancel={onExit}
      aria-labelledby="demo-title"
      aria-describedby="demo-description"
      className="m-auto max-h-dvh w-full max-w-lg overflow-x-hidden overflow-y-auto overscroll-contain rounded-3xl bg-mist px-4 pt-3 pb-5 text-ink shadow-xl backdrop:bg-[#03142f]/70 backdrop:backdrop-blur-sm"
    >
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <h2 id="demo-title" className="inline-flex items-center gap-2 text-xl font-extrabold">
            <CardsIcon size={24} weight="fill" className="text-blue" /> Swipe demo
          </h2>
          <button type="button" onClick={onExit} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-blue">
            Exit demo <XIcon size={18} weight="bold" />
          </button>
        </div>
        <p id="demo-description" className="mt-1 mb-4 text-sm leading-5 text-steel">
          These profiles are fictional. Nothing is sent or saved.
          {index === 0 && " Swipe right on Maya to see a simulated match."}
        </p>
      </div>
      {current ? (
        <SwipeDeck
          demo
          profiles={profiles.slice(index)}
          busy={!!leaving || match}
          leaving={leaving}
          onDecision={setLeaving}
        />
      ) : (
        <p role="status" className="my-10 text-center text-xl font-extrabold">You’ve tried all three profiles.</p>
      )}
      <div className="mx-auto mt-3 flex max-w-md items-center justify-between text-sm font-bold">
        <span className="text-steel">{Math.min(index + 1, profiles.length)} of {profiles.length}</span>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-1.5 text-blue"
          disabled={!!leaving}
          onClick={() => setIndex(0)}
        >
          <ArrowCounterClockwiseIcon weight="bold" size={18} /> Reset demo
        </button>
      </div>
      {match && (
        <MatchOverlay
          demo
          me={{ name: "Miles", photo: miles.src }}
          them={{ name: "Maya", photo: maya.src }}
          onClose={() => setMatch(false)}
        />
      )}
    </dialog>
  );
}
