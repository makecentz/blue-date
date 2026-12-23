"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
export function PlanTime({ startsAt }: { startsAt: string }) {
  const local = useSyncExternalStore(subscribe, () => true, () => false);
  const date = new Date(startsAt);
  return (
    <time dateTime={startsAt}>
      {local ? date.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "View time in Plans"}
    </time>
  );
}
