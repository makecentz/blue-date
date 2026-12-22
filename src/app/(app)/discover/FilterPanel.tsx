"use client";
import Link from "next/link";
import { useState, useTransition, type RefObject } from "react";
import { XIcon, TrashIcon, CrownSimpleIcon } from "@phosphor-icons/react";
import { choices, interests, slots } from "@/lib/profile-details";
import { categories, type Search, type SearchPreset } from "@/lib/discovery";
import { GOALS, SCHEDULES, TRADES, KIDS, US_STATES } from "@/lib/plans";
import { btn } from "@/components/ui";
import { saveFilters } from "../preferences";
const field = "mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-medium text-ink";
const label = "block text-[13px] font-bold";
type Props = {
  dialog: RefObject<HTMLDialogElement | null>;
  f: Search;
  apply: (value: Search) => void;
  paid: boolean;
  genders: string[];
  presets: SearchPreset[];
  saved: boolean;
};
export function FilterPanel({ dialog, f, apply, paid, genders, presets, saved }: Props) {
  const [status, setStatus] = useState("");
  const [busy, start] = useTransition();
  const choose = (key: string, title: string, options: Record<string, string> | string[]) => {
    const pairs = Array.isArray(options) ? options.map((v) => [v, v]) : Object.entries(options);
    return (
      <label className={label}>
        {title}
        <select name={key} className={field} defaultValue={f[key] || ""}>
          <option value="">Any</option>
          {pairs.map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
    );
  };
  const number = (key: string, title: string, min: number, max: number) => (
    <label className={label}>
      {title}
      <input
        type="number"
        min={min}
        max={max}
        className={field}
        placeholder={String(key === "max" ? max : min)}
        name={key}
        defaultValue={f[key]}
      />
    </label>
  );
  const input = (key: string, title: string) => (
    <label className={label}>
      {title}
      <input name={key} className={field} defaultValue={f[key]} maxLength={64} />
    </label>
  );
  const done = (s: Search) => {
    dialog.current?.close();
    apply(s);
    setStatus("");
  };
  return (
    <dialog
      ref={dialog}
      aria-label="Discovery filters"
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(580px,94vw)] overflow-auto rounded-3xl bg-white text-ink shadow-xl backdrop:bg-black/40"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-6 py-4">
        <h2 className="text-xl font-extrabold">Search filters</h2>
        <button aria-label="Close filters" onClick={() => dialog.current?.close()}>
          <XIcon size={22} />
        </button>
      </header>
      {presets.length > 0 && (
        <div className="flex flex-wrap gap-2 px-6 pt-5">
          {presets.map((p) => (
            <div
              key={p.name}
              className="flex max-w-full items-center gap-3 rounded-full bg-ice px-4 py-2 text-xs font-bold text-blue"
            >
              <button type="button" className="truncate" onClick={() => done(p.filters)}>
                {p.name}
              </button>
              <button
                disabled={busy}
                aria-label={"Delete " + p.name}
                onClick={() =>
                  start(async () => {
                    setStatus((await saveFilters(p.name, null)) ? "Search removed" : "Couldn’t remove search");
                  })
                }
              >
                <TrashIcon size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
      <form
        key={JSON.stringify(f)}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const name = String(data.get("name") || "").trim();
          data.delete("name");
          const values = Object.fromEntries(Array.from(data.entries()).filter(([, v]) => v)) as Search;
          if (Number(values.min || 18) > Number(values.max || 120))
            return setStatus("Minimum age must be below the maximum.");
          if ((e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "save") {
            if (!name) return setStatus("Name this search to save it.");
            start(async () =>
              setStatus(
                (await saveFilters(name, values).catch(() => false))
                  ? "Search saved."
                  : "Use a unique name and keep up to 12 saved searches.",
              ),
            );
          } else done(values);
        }}
      >
        <div className="grid grid-cols-2 gap-4 px-6 py-5">
          {choose("category", "Browse", categories)}
          {choose("sort", "Sort by", { distance: "Closest", fit: "Best fit" })}
          {number("min", "Minimum age", 18, 120)}
          {number("max", "Maximum age", 18, 120)}
          {choose(
            "gender",
            "Show",
            Object.fromEntries(
              genders.map((g) => [g, g === "man" ? "Men" : g === "woman" ? "Women" : "Nonbinary people"]),
            ),
          )}
          {choose("radius", "Within", {
            10: "10 miles",
            25: "25 miles",
            50: "50 miles",
            100: "100 miles",
            250: "250 miles",
          })}
          {input("location", "City or state")}
          {choose("goal", "Dating goal", GOALS)}
          {choose("interest", "Interest", interests)}
          <div className="grid gap-1">
            {[
              ["verified", "ID verified"],
              ["active", "Active in 24 hours"],
              ["overlap", "Shared free time"],
            ].map(([k, v]) => (
              <label key={k} className="flex gap-2 text-xs font-semibold">
                <input type="checkbox" name={k} defaultChecked={!!f[k]} />
                {v}
              </label>
            ))}
          </div>
          <p className="col-span-2 text-xs text-steel">
            Distances are estimates between city centers. Members without an estimate are excluded when a radius is
            set.{" "}
            <Link className="font-bold text-blue" href="/account/edit">
              Edit your preferences
            </Link>
          </p>
          <h3 className="col-span-2 flex items-center gap-2 border-t border-line pt-5 font-bold">
            <CrownSimpleIcon className="text-blue" size={20} />
            Advanced filters
          </h3>
          {paid ? (
            <>
              {choose("trade", "Trade", TRADES)}
              {choose("schedule", "Shift", SCHEDULES)}
              {input("work", "Occupation")}
              {input("industry", "Industry")}
              {choose("slot", "Shared time", slots)}
              {choose("family", "Family plans", KIDS)}
              {choose("education", "Education", choices.education!)}
              {choose("children", "Children", choices.children!)}
              {choose("smoking", "Smoking", choices.smoking!)}
              {choose("drinking", "Drinking", choices.drinking!)}
              {number("height", "Min. height (cm)", 90, 260)}
              {number("score", "Min. fit (%)", 0, 100)}
            </>
          ) : (
            <Link className="col-span-2 text-sm font-semibold text-blue" href="/pricing">
              Explore trade, lifestyle and travel filters with Deluxe
            </Link>
          )}
          <div className="col-span-2 flex items-end gap-2">
            <label className={label + " flex-1"}>
              Save this search
              <input name="name" placeholder="e.g. Weekend hikes" className={field} maxLength={48} />
            </label>
            <button
              disabled={busy}
              value="save"
              type="submit"
              className="rounded-xl bg-ice px-5 py-3 text-sm font-bold text-blue"
            >
              Save
            </button>
          </div>
        </div>
        <footer className="sticky bottom-0 border-t border-line bg-white px-6 py-3">
          {status && (
            <p role="status" className="mb-3 text-sm">
              {status}
            </p>
          )}
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => done({})} className="text-sm font-bold">
              Clear all
            </button>
            <button type="submit" className={btn.primary}>
              Apply filters
            </button>
          </div>
        </footer>
      </form>
      {paid && !saved && (
        <form action="/discover" className="border-t border-line bg-mist p-6">
          <h3 className="font-extrabold">Travel mode</h3>
          <p className="mt-1 text-sm text-steel">
            Search from another US city without changing your public profile.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className={label}>
              Destination
              <input required name="city" maxLength={80} className={field} />
            </label>
            <label className={label}>
              State
              <select required name="state" className={field}>
                {US_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="mt-3 text-sm font-bold text-blue">Explore destination</button>
        </form>
      )}
    </dialog>
  );
}
