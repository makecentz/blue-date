import type { Details } from "@/lib/profile-details";
import type { Profile, PublicProfile } from "@/lib/session";

export type Person = PublicProfile & {
  details: Details | null;
  distance: number | null;
  online: boolean;
  recent: boolean;
  available: boolean;
  shared: string[];
  reasons: string[];
  score: number | null;
  favorite: boolean;
  fresh: boolean;
};
export type Search = Record<string, string>;
export type SearchPreset = { name: string; filters: Search };
export const categories = {
  all: "For you",
  near: "Nearby",
  online: "Online now",
  open: "Off the clock",
  overlap: "Shared time",
  weekend: "Weekend",
  lunch: "Lunch break",
  active: "Recently active",
  new: "New here",
  common: "Shared interests",
  compatible: "Best fit",
  verified: "Verified",
};

export function explain(me: Profile, p: PublicProfile, shared: string[], mine: string[], theirs: string[]) {
  const common = mine.filter((i) => theirs.includes(i));
  const reasons: string[] = [];
  let possible = 0,
    points = 0,
    known = 0;
  function factor(knownBoth: unknown, matched: unknown, value: number, reason: string) {
    if (!knownBoth) return;
    possible += value;
    known++;
    if (matched) {
      points += value;
      reasons.push(reason);
    }
  }
  factor(shared.length, shared.length, 35, shared.join(", "));
  factor(
    me.relationship_goal && p.relationship_goal,
    me.relationship_goal === p.relationship_goal,
    25,
    "Similar relationship goals",
  );
  factor(mine.length && theirs.length, common.length, 20, common.join(", "));
  factor(me.schedule && p.schedule, me.schedule === p.schedule, 10, "Same shift pattern");
  factor(me.wants_kids && p.wants_kids, me.wants_kids === p.wants_kids, 10, "Similar family plans");
  return { score: known >= 2 ? Math.round((100 * points) / possible) : null, reasons };
}

export function refine(list: Person[], f: Search, mine: string[], paid: boolean) {
  const has = (value: string | null | undefined, needle: string) =>
    !needle || !!value?.toLowerCase().includes(needle.toLowerCase().trim());
  const found = list.filter((p) => {
    const d = p.details;
    if (p.age < Number(f.min || 18) || p.age > Number(f.max || 120)) return false;
    if ((f.gender && p.gender !== f.gender) || (f.goal && p.relationship_goal !== f.goal)) return false;
    if (f.radius && (p.distance === null || p.distance > Number(f.radius))) return false;
    if ((f.verified && !p.id_verified) || (f.active && !p.recent) || (f.overlap && !p.shared.length)) return false;
    if (!has(p.city + ", " + p.state, f.location) || (f.interest && !d?.interests.includes(f.interest)))
      return false;
    if (paid) {
      if (
        (f.trade && p.trade !== f.trade) ||
        (f.schedule && p.schedule !== f.schedule) ||
        (f.family && p.wants_kids !== f.family)
      )
        return false;
      if ((f.score && (p.score ?? -1) < Number(f.score)) || (f.height && (d?.height_cm ?? 0) < Number(f.height)))
        return false;
      if (!has(d?.occupation, f.work) || !has(d?.industry, f.industry)) return false;
      if (f.slot && !p.shared.includes(f.slot)) return false;
      for (const field of ["education", "smoking", "drinking", "children"] as const)
        if (f[field] && d?.[field] !== f[field]) return false;
    }
    switch (f.category) {
      case "near":
        return p.distance !== null && p.distance <= 50;
      case "online":
        return p.online;
      case "active":
        return p.recent;
      case "verified":
        return p.id_verified;
      case "new":
        return p.fresh;
      case "overlap":
        return !!p.shared.length;
      case "open":
        return p.available;
      case "weekend":
        return p.shared.some((s) => s.startsWith("Weekend"));
      case "lunch":
        return p.shared.some((s) => s.endsWith("afternoons"));
      case "common":
        return d?.interests.some((i) => mine.includes(i));
      case "compatible":
        return p.score !== null;
      default:
        return true;
    }
  });
  if (f.category === "near" || f.sort === "distance")
    found.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  else if (f.category === "compatible" || f.sort === "fit")
    found.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  return found;
}
