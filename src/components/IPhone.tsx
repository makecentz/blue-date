"use client";

import type { ReactNode } from "react";
import { tellIPhone, useIPhoneApp } from "@/lib/iphone";

/** Opens one of the iPhone app's own screens. Hidden everywhere else. */
export function IPhoneButton({ opens, className, children }: {
  opens: "features" | "checkIn"; className?: string; children: ReactNode;
}) {
  return useIPhoneApp() ? (
    <button type="button" className={className} onClick={() => tellIPhone({ type: opens })}>{children}</button>
  ) : null;
}

/** Leaves out browser-only controls that can't work in the iPhone app. */
export function NotOnIPhone({ children }: { children: ReactNode }) {
  return useIPhoneApp() ? null : children;
}
