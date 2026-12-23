"use client";
import { CheckIcon, LockKeyIcon } from "@phosphor-icons/react";
import { slots } from "@/lib/profile-details";

// Shared times are stored as six weekday/weekend buckets. Keep each selection one-to-one.
export function Availability({ value, change }: { value: string[]; change: (v: string[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-4 text-lg font-extrabold tracking-tight">Weekly availability</legend>
      <div className="grid grid-cols-[auto_repeat(3,minmax(0,1fr))] items-center gap-x-1.5 gap-y-2 text-center text-[11px] sm:gap-x-3 sm:text-sm">
        <span />
        {["Morning", "Afternoon", "Evening"].map((time) => <span key={time} className="font-bold text-steel">{time}</span>)}
        {["Weekday", "Weekend"].map((period) => (
          <div className="contents" key={period}>
            <b className="text-left text-xs font-extrabold sm:text-sm">{period === "Weekday" ? "Mon–Fri" : "Sat–Sun"}</b>
            {slots.filter((s) => s.startsWith(period)).map((slot) => {
              const checked = value.includes(slot);
              return (
                <button
                  type="button"
                  key={slot}
                  aria-label={slot}
                  aria-pressed={checked}
                  onClick={() => change(checked ? value.filter((s) => s !== slot) : [...value, slot])}
                  className={"grid min-h-11 place-items-center rounded-full text-[13px] font-extrabold transition active:scale-95 " +
                    (checked ? "bg-blue text-white shadow-soft" : "border border-line bg-white text-navy hover:border-blue")}
                >
                  {checked ? <CheckIcon size={18} weight="bold" /> : slot.includes("mornings") ? "AM" : slot.includes("afternoons") ? "PM" : "Eve"}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-3 rounded-2xl bg-ice p-4 text-[13px] leading-relaxed text-navy">
        <LockKeyIcon size={23} weight="duotone" className="shrink-0 text-blue" />
        Optional. Members see the times you have in common.
      </p>
    </fieldset>
  );
}
