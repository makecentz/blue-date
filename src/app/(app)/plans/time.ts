// These are suggestions for the member's device clock. Never infer an exact
// schedule from the broad availability that the two people chose to share.
export const windows = {
  mornings: ["08:30", "09:00", "09:30", "10:00", "10:30", "11:00"],
  afternoons: ["12:00", "12:30", "13:00", "14:00", "15:00", "16:00"],
  evenings: ["17:30", "18:00", "18:30", "19:00", "19:30", "20:00"],
};

export function dateKey(day: Date) {
  return [day.getFullYear(), String(day.getMonth() + 1).padStart(2, "0"), String(day.getDate()).padStart(2, "0")].join("-");
}

export function dateOffset(base: string, offset: number) {
  const day = new Date(base + "T12:00");
  day.setDate(day.getDate() + offset);
  return dateKey(day);
}

export function sharedWindow(date: string, period: keyof typeof windows) {
  const weekend = [0, 6].includes(new Date(date + "T12:00").getDay());
  return (weekend ? "Weekend " : "Weekday ") + period;
}

export function validTime(when: string, now: number) {
  const start = new Date(when);
  // Reject skipped local times during daylight-saving changes.
  return Number.isFinite(+start) &&
    dateKey(start) + "T" + String(start.getHours()).padStart(2, "0") + ":" + String(start.getMinutes()).padStart(2, "0") === when &&
    +start > now && +start <= now + 180 * 86400000;
}

export function suggestedTime(slots: string[], now: number) {
  const today = dateKey(new Date(now));
  for (let offset = 0; offset <= 7; offset++) {
    const day = dateOffset(today, offset);
    for (const period of Object.keys(windows) as (keyof typeof windows)[]) {
      if (slots.length && !slots.includes(sharedWindow(day, period))) continue;
      for (const time of windows[period]) {
        const when = day + "T" + time;
        if (Date.parse(when) >= now + 2 * 3600000) return { day, period };
      }
    }
  }
  return { day: dateOffset(today, 1), period: "mornings" as const };
}
