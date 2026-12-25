"use client";

import { useZone } from "../plans/Schedule";

/** The visitor's time zone may differ from the server's. */
export function PlanTime({ startsAt }: { startsAt: string }) {
  const timeZone = useZone();
  return (
    <time dateTime={startsAt}>
      {new Date(startsAt).toLocaleString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
        timeZone,
      })}
    </time>
  );
}
