"use client";
import { useState } from "react";
import type { Search } from "@/lib/discovery";

const thumb = "pointer-events-none absolute inset-x-0 h-10 w-full appearance-none bg-transparent accent-blue " +
  "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none " +
  "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[4px] [&::-webkit-slider-thumb]:border-blue " +
  "[&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:pointer-events-auto " +
  "[&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-blue [&::-moz-range-thumb]:bg-white";
const radii = ["10", "25", "50", "100", "250", ""];
const position = (n: number) => ((n - 18) / 102) * 100 + "%";

export function FilterRanges({ filters }: { filters: Search }) {
  const [low,setLow] = useState(Number(filters.min || 18));
  const [high,setHigh] = useState(Number(filters.max || 120));
  const [radius,setRadius] = useState(filters.radius || "");
  const summary = low === 18 && high === 120 ? "18 and up" : low + (high === 120 ? "+" : " – " + high);
  return (
    <>
      <fieldset className="col-span-2 min-w-0">
        <legend className="flex w-full justify-between text-sm font-bold">Age range <span className="text-blue">{summary}</span></legend>
        <div className="relative mt-2 flex h-10 items-center">
          <div className="relative mx-3 h-1.5 w-full rounded-full bg-line">
            <div className="absolute h-full rounded-full bg-blue" style={{ left: position(low), right: position(138 - high) }} />
          </div>
          <input type="range" aria-label="Minimum age" min="18" max="120" value={low}
            onChange={e => setLow(Math.min(high, e.target.valueAsNumber))}
            className={thumb + (low === high && high === 120 ? " z-10" : "")} />
          <input type="range" aria-label="Maximum age" min="18" max="120" value={high}
            onChange={e => setHigh(Math.max(low, e.target.valueAsNumber))} className={thumb} />
        </div>
        <input type="hidden" name="min" value={low === 18 ? "" : low} />
        <input type="hidden" name="max" value={high === 120 ? "" : high} />
      </fieldset>
      <label className="col-span-2 block text-sm font-bold">
        <span className="flex justify-between">Distance <span className="text-blue">{radius ? "Within " + radius + " miles" : "Any distance"}</span></span>
        <input aria-label="Maximum distance" aria-valuetext={radius ? radius + " miles" : "Any distance"}
          type="range" min="0" max={radii.length-1} step="1" value={radii.indexOf(radius)}
          onChange={e=>setRadius(radii[e.target.valueAsNumber])} className="mt-1 h-10 w-full accent-blue" />
        <input type="hidden" name="radius" value={radius} />
      </label>
    </>
  );
}

export function FilterChoices({ name, title, options, initial }: {
  name: string; title: string; options: Record<string,string>; initial?: string;
}) {
  return (
    <fieldset className="col-span-2">
      <legend className="mb-3 text-base font-extrabold tracking-tight">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {Object.entries({ "": "Any", ...options }).map(([key,text]) => (
          <label key={key} className="cursor-pointer">
            <input type="radio" className="peer sr-only" name={name} value={key} defaultChecked={(initial || "") === key} />
            <span className="inline-flex min-h-10 items-center rounded-full border border-line px-3.5 text-[13px] font-bold peer-checked:border-transparent peer-checked:bg-blue peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-sky">{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
