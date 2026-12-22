"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CoinIcon, EyeIcon, HardHatIcon, Photo, StarIcon } from "./ui";

export type RevealItem = {
  key: string; // timestamp used to reveal
  id: string | null; // null while hidden
  revealed: boolean;
  name: string | null;
  age: number | null;
  city: string | null;
  state: string | null;
  trade: string | null;
  photo: string | null;
  when: string;
  super?: boolean;
  note?: string | null;
};

export function RevealGrid({
  items,
  freeAvailable,
  coins,
  reveal,
  emptyText,
}: {
  items: RevealItem[];
  freeAvailable: boolean;
  coins: number;
  reveal: (key: string) => Promise<{ ok: boolean; error?: string; data?: string }>;
  emptyText: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justRevealed, setJustRevealed] = useState<string | null>(null);
  const [, start] = useTransition();

  if (!items.length)
    return (
      <div className="mt-6 rounded-[var(--radius-card)] bg-white p-8 text-center shadow-card">
        <span className="bg-blue-gradient mx-auto grid size-16 place-items-center rounded-full text-white">
          <EyeIcon className="size-8" />
        </span>
        <p className="mx-auto mt-4 max-w-sm leading-relaxed text-steel">{emptyText}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-4 text-sm font-bold text-blue">
          <Link href="/discover">Discover people</Link>
          <Link href="/account/edit">Improve profile</Link>
        </div>
      </div>
    );

  return (
    <>
      {error && (
        <p className="mb-3 rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">
          {error}{" "}
          <Link href="/pricing#coins" className="underline">
            Get coins
          </Link>
        </p>
      )}
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {items.map((v) => {
          const hidden = !v.revealed;
          const card = (
            <div
              className={`relative aspect-[3/4] overflow-hidden rounded-3xl shadow-card ${justRevealed === v.key ? "pop-in" : ""}`}
            >
              <Photo src={hidden ? null : v.photo} name={v.name} blur={hidden} className="size-full" />
              {v.super && (
                <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-blue">
                  <StarIcon className="size-3" /> Super like
                </span>
              )}
              <div className="bg-photo-fade absolute inset-x-0 bottom-0 p-3 pt-12 text-white">
                <p className="font-extrabold">{hidden ? "Private profile" : v.name + ", " + v.age}</p>
                {v.trade && (
                  <p className="flex items-center gap-1 text-xs font-semibold text-sky">
                    <HardHatIcon className="size-3" /> {v.trade}
                  </p>
                )}
                <p className="text-[11px] text-white/70">
                  {!hidden && v.city + ", " + v.state + " · "}
                  {v.when}
                </p>
                {!hidden && v.note && <p className="mt-2 line-clamp-2 text-sm">{v.note}</p>}
              </div>
              {hidden && (
                <div className="absolute inset-0 grid place-items-center">
                  <span className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-extrabold text-blue shadow-card">
                    {busy === v.key ? (
                      "Revealing…"
                    ) : freeAvailable ? (
                      "Free reveal"
                    ) : (
                      <>
                        Reveal <CoinIcon className="size-4" />1
                      </>
                    )}
                  </span>
                </div>
              )}
            </div>
          );
          return hidden ? (
            <button
              key={v.key}
              disabled={!!busy}
              className="text-left transition active:scale-95"
              onClick={() => {
                setError(null);
                if (!freeAvailable && coins < 1) return setError("You're out of coins.");
                setBusy(v.key);
                start(async () => {
                  const res = await reveal(v.key);
                  setBusy(null);
                  if (!res.ok) return setError(res.error ?? "Something went wrong.");
                  setJustRevealed(v.key);
                  router.refresh();
                });
              }}
            >
              {card}
            </button>
          ) : (
            <Link key={v.key} href={`/profile/${v.id}`} className="transition active:scale-95">
              {card}
            </Link>
          );
        })}
      </div>
    </>
  );
}
