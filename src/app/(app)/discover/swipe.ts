export type Decision = "pass" | "like" | "super";

// Make the threshold proportional for narrow screens without penalizing wide ones.
export function swipeThreshold(width: number) {
  return Math.max(64, Math.min(110, Math.round(width * 0.25)));
}

export function swipeDecision(dx: number, dy: number, width: number): "pass" | "like" | null {
  if (Math.abs(dx) < swipeThreshold(width) || Math.abs(dx) <= Math.abs(dy) * 1.4) return null;
  return dx < 0 ? "pass" : "like";
}

export function isMutualMatch(kind: Decision, serverMatched?: boolean) {
  return kind !== "pass" && serverMatched === true;
}

export type View = "Swipe" | "List" | "Grid";

export function discoveryView(saved: boolean, mobile: boolean, preferred: string | null): View {
  if (preferred === "List" || preferred === "Grid") return preferred;
  if (!saved && (preferred === "Swipe" || mobile)) return "Swipe";
  return "Grid";
}
