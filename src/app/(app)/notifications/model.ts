export const categories = {
  matches: "Matches",
  messages: "Messages",
  likes: "Likes",
  views: "Profile views",
  plans: "Date plans",
  events: "Events",
};
export type Category = keyof typeof categories;
export type Activity = { category: Category; label: string; destination: string; happened_at: string };
export type Feed = { member: string; seen: string | null; muted: boolean; items: Activity[] };
export type Preferences = {
  channels: Category[];
  quiet: boolean;
  quiet_from: string;
  quiet_until: string;
  time_zone: string;
  digest: "daily" | "weekly" | "off";
};
export const browserKey = (member: string) => "bd:alerts:" + member;
