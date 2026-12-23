"use client";
import Link from "next/link";
import { useState, useTransition, type RefObject } from "react";
import { XIcon, TrashIcon, CrownSimpleIcon } from "@phosphor-icons/react";
import { choices, interests, slots } from "@/lib/profile-details";
import { categories, type Search, type SearchPreset } from "@/lib/discovery";
import { GOALS, SCHEDULES, TRADES, KIDS, US_STATES } from "@/lib/plans";
import { FilterRanges, FilterChoices } from "./FilterRanges";
import { btn } from "@/components/ui";
import { saveFilters } from "../preferences";
const field = "mt-1.5 w-full rounded-2xl border border-line bg-white px-3 py-3 text-sm font-medium text-ink";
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
  const [revision, setRevision] = useState(0);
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
      onClose={(e) => {
        e.currentTarget.scrollTop = 0;
        setStatus("");
        setRevision((n) => n + 1);
      }}
      className="fixed inset-0 m-auto max-sm:h-dvh max-sm:max-h-dvh max-sm:w-screen max-sm:max-w-none max-sm:rounded-none max-h-[90dvh] w-[min(580px,94vw)] overflow-auto rounded-3xl bg-white text-ink shadow-xl backdrop:bg-black/40"
    >
      <header className="sticky top-0 z-10 flex items-center justify-between bg-white px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
        <button className="grid size-11 place-items-center rounded-full border border-line" aria-label="Close filters" onClick={() => dialog.current?.close()}>
          <XIcon size={22} />
        </button>
        <h2 className="text-xl font-extrabold tracking-tight">Filters</h2>
        <button type="button" className="min-h-11 font-bold text-blue" onClick={() => done({})}>Reset</button>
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
        key={revision + JSON.stringify(f)}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const name = String(data.get("name") || "").trim();
          data.delete("name");
          if (data.get("category") === "all") data.delete("category");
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
        <button className="sr-only" type="submit" tabIndex={-1}>Show profiles</button>
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 px-5 py-4">
          <div className="col-span-2">{input("location", "City or state")}</div>
          <FilterRanges filters={f} />
          {paid && <FilterChoices title="Shared free time" name="slot" initial={f.slot} options={Object.fromEntries(slots.map(s=>[s,s]))} />}
          <FilterChoices title="Looking for" name="goal" initial={f.goal} options={GOALS} />
          <div className="col-span-2 divide-y divide-line">
            {[
              ["verified", "ID verified only"],
              ["active", "Active in 24 hours"],
              ["overlap", "Only people with shared free time"],
            ].map(([k, v]) => (
              <label key={k} className="flex min-h-12 cursor-pointer items-center justify-between gap-2 text-sm font-bold">
                {v}
                <input className="peer sr-only" type="checkbox" name={k} defaultChecked={!!f[k]} />
                <span aria-hidden className="h-6 w-11 shrink-0 rounded-full bg-steel/40 p-0.5 transition peer-checked:bg-blue peer-focus-visible:ring-2 peer-focus-visible:ring-sky after:block after:size-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
              </label>
            ))}
          </div>
          {choose("category", "Browse", categories)}
          {choose("sort", "Sort by", { distance: "Closest", fit: "Best fit" })}
          {choose("gender","Show",Object.fromEntries(genders.map(g => [g, g === "man" ? "Men" : g === "woman" ? "Women" : "Nonbinary people"])))}
          {choose("interest", "Interest", interests)}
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
        <footer className="sticky bottom-0 z-20 border-t border-line bg-white px-5 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
          {status && (
            <p role="status" className="mb-3 text-sm">
              {status}
            </p>
          )}
          <button type="submit" className={btn.primary + " w-full"}>
            Show profiles
          </button>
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
