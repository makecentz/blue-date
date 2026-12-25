export type Decision = "pass" | "like" | "super";

// Require a deliberate sideways movement, even when someone flicks up the page.
// Paid actions must never be triggered by a gesture.
export function swipeThreshold(width: number) {
  return Math.max(64, Math.min(110, width * 0.24));
}

export function swipeDecision(dx: number, dy: number, width: number) {
  if (Math.abs(dx) < swipeThreshold(width) || Math.abs(dx) < Math.abs(dy) * 1.25) return null;
  return dx > 0 ? "like" : "pass";
}

export function isMutualMatch(kind: Decision, serverMatched?: boolean) {
  return kind !== "pass" && serverMatched === true;
}

export type View = "Swipe" | "List" | "Grid";

export function discoveryView(saved: boolean, mobile: boolean, preferred: string | null): View {
  if (preferred === "Grid" || preferred === "List" || (preferred === "Swipe" && !saved)) return preferred;
  return !saved && mobile ? "Swipe" : "Grid";
}
