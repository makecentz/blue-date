"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, useTransition } from "react";
import { LockSimpleIcon } from "@phosphor-icons/react";
import { Photo } from "@/components/ui";
import { COIN_ACTIONS } from "@/lib/plans";
import { softPanel } from "../account/MemberUI";
import { revealViewerAction } from "../actions";
import { groupVisits, type Visit } from "./visits";

const subscribe = () => () => {};
const revealCost = COIN_ACTIONS.find((a) => a.key === "reveal_viewer")!.cost;
const row = "flex min-h-[78px] w-full items-center gap-3 py-3 text-left text-sm hover:text-blue";

export function VisitorList({ visits, coins, free, now }: {
  visits: Visit[];
  coins: number;
  free: boolean;
  now: number;
}) {
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  const local = useSyncExternalStore(subscribe, () => true, () => false);
  const groups = groupVisits(visits, now);
  function reveal(at: string) {
    if (pending || (!free && !window.confirm(`Reveal this visitor for ${revealCost} coin?`))) return;
    setSelected(at);
    setError("");
    start(async () => {
      try {
        const response = await revealViewerAction(at);
        if (!response.ok) setError(response.error);
      } catch {
        setError("Couldn't confirm the reveal. Refresh to check your balance.");
      }
    });
  }

  // Use the device time zone once hydrated. The initial UTC list is identical on the server and client.
  return Object.entries(local ? groups : { Visits: visits }).map(([title, entries]) => entries.length > 0 && (
    <section key={title} className="space-y-2">
      <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
      <ul className={softPanel + " divide-y divide-line px-4 py-1"}>
        {entries.map(({ at, person }: Visit) => {
          const timestamp = (
            <time dateTime={at} className="shrink-0 text-xs text-steel">
              {local ? new Date(at).toLocaleString("en-US", title === "Earlier"
                ? { month: "short", day: "numeric", year: "numeric" }
                : { hour: "numeric", minute: "2-digit" }) : new Date(at).toISOString().slice(0, 10)}
            </time>
          );
          const locked = (
            <>
              <span className="grid size-[50px] shrink-0 place-items-center rounded-full bg-ice text-blue">
                <LockSimpleIcon size={21} weight="duotone" />
              </span>
              <span className="min-w-0 grow">
                <span className="block font-bold">Hidden visitor</span>
                <span className="mt-1 block text-xs font-bold text-blue">
                  {pending && selected === at ? "Revealing…" : free ? "Free reveal" : coins >= revealCost ? `Reveal for ${revealCost} coin` : "Get coins to reveal"}
                </span>
              </span>
              {timestamp}
            </>
          );
          return (
            <li key={at}>
              {person ? (
                <Link prefetch={false} href={"/profile/" + person.id} className={row}>
                  <Photo src={person.photo} name={person.name} className="size-[50px] shrink-0 rounded-full" />
                  <span className="min-w-0 grow">
                    <span className="block font-extrabold [overflow-wrap:anywhere]">{person.name}</span>
                    <span className="mt-1 block truncate text-xs text-steel">{person.location}</span>
                  </span>
                  {timestamp}
                </Link>
              ) : !free && coins < revealCost ? (
                <Link href="/pricing#coins" className={row}>{locked}</Link>
              ) : (
                <button type="button" className={row} disabled={pending} onClick={() => reveal(at)}>{locked}</button>
              )}
              {selected === at && error && <p role="alert" className="pb-3 text-sm font-semibold text-red-600">{error}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  ));
}
