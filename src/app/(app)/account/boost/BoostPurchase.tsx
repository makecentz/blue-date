"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { LightningIcon } from "@phosphor-icons/react";
import { buyTimedAction } from "../../actions";
import { COIN_ACTIONS } from "@/lib/plans";

const cost = COIN_ACTIONS.find((a) => a.key === "boost_30m")!.cost;
const button = "flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#fff] px-5 py-3 text-base font-extrabold text-[#1757e4] shadow-xl disabled:opacity-70";

export function BoostPurchase({ coins }: { coins: number }) {
  const confirm = useRef<HTMLDialogElement>(null);
  const [busy, start] = useTransition();
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState("");
  const done = result !== null;
  function purchase() {
    if (busy || done || coins < cost) return;
    confirm.current?.close();
    setError("");
    start(async () => {
      try {
        const res = await buyTimedAction("boost_30m");
        if (res.ok) setResult(res.data ?? coins - cost);
        else setError(res.error);
      } catch {
        setError("Couldn’t confirm the boost. Check your balance before trying again.");
      }
    });
  }
  return (
    <div className="mx-auto flex w-full max-w-md grow flex-col">
      <dialog
        ref={confirm}
        aria-labelledby="boost-confirm-title"
        className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-[26px] bg-white p-6 text-center text-ink shadow-2xl backdrop:bg-[#051434]/60 backdrop:backdrop-blur-sm"
      >
        <span className="bg-blue-gradient mx-auto grid size-14 place-items-center rounded-full text-white">
          <LightningIcon weight="fill" size={29} />
        </span>
        <h2 id="boost-confirm-title" className="mt-4 text-xl font-extrabold tracking-tight">Confirm your boost</h2>
        <p className="mt-2 text-sm leading-relaxed text-steel">
          Spend {cost} coins to boost your profile for 30 minutes?
        </p>
        <div className="mt-5 grid gap-1 text-sm font-bold">
          <button type="button" className="min-h-12 rounded-full bg-blue text-white" onClick={purchase} disabled={busy}>
            Spend {cost} coins
          </button>
          <button type="button" className="min-h-11" onClick={() => confirm.current?.close()}>Cancel</button>
        </div>
      </dialog>
      <dl className="divide-y divide-white/25 rounded-[22px] border border-white/30 bg-white/15 px-5 py-1 text-sm font-bold">
        <div className="flex justify-between gap-3 py-4"><dt>Current balance</dt><dd>{result ?? coins} coins</dd></div>
        {!done && (
          <div className="flex justify-between gap-3 py-4">
            <dt>{coins >= cost ? "After boost" : "More coins needed"}</dt>
            <dd>{Math.abs(coins - cost)} {Math.abs(coins - cost) === 1 ? "coin" : "coins"}</dd>
          </div>
        )}
      </dl>
      <div aria-live="polite" className="my-5 text-center font-bold">{done ? "Your boost is active." : error}</div>
      <div className="mt-auto">
        {done ? <Link href="/account" className={button}>Back to profile</Link> : coins < cost ? (
          <Link href="/pricing#coins" className={button}>Get coins to boost</Link>
        ) : (
          <button type="button" onClick={() => confirm.current?.showModal()} disabled={busy} className={button}>
            {busy ? "Activating…" : `Boost for ${cost} coins`} <LightningIcon weight="bold" size={20} />
          </button>
        )}
        {!done && <Link href="/account" className="mt-2 block py-3 text-center text-sm font-bold">Maybe later</Link>}
      </div>
    </div>
  );
}
