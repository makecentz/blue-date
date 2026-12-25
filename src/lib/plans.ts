// Prices and coin costs. Keep coin costs in sync with public.coin_cost() in the SQL migration.

export const LAUNCH_BADGE = "Limited-time launch pricing";

export type PlanKey = "deluxe_monthly" | "deluxe_6mo" | "vip_monthly";
export type CoinPackKey = "coins_5" | "coins_10" | "coins_20";

export const PLANS: Record<
  PlanKey,
  { tier: "deluxe" | "vip"; name: string; price: string; period: string; envPrice: string }
> = {
  deluxe_monthly: {
    tier: "deluxe",
    name: "Deluxe",
    price: "$14.99",
    period: "a month",
    envPrice: "STRIPE_PRICE_DELUXE_MONTHLY",
  },
  deluxe_6mo: {
    tier: "deluxe",
    name: "Deluxe, 6 months",
    price: "$59.99",
    period: "every 6 months",
    envPrice: "STRIPE_PRICE_DELUXE_6MO",
  },
  vip_monthly: {
    tier: "vip",
    name: "VIP",
    price: "$29.99",
    period: "a month",
    envPrice: "STRIPE_PRICE_VIP_MONTHLY",
  },
};

export const COIN_PACKS: Record<CoinPackKey, { coins: number; price: string; perCoin: string; envPrice: string }> =
  {
    coins_5: { coins: 5, price: "$2.99", perCoin: "$0.60", envPrice: "STRIPE_PRICE_COINS_5" },
    coins_10: { coins: 10, price: "$4.99", perCoin: "$0.50", envPrice: "STRIPE_PRICE_COINS_10" },
    coins_20: { coins: 20, price: "$8.99", perCoin: "$0.45", envPrice: "STRIPE_PRICE_COINS_20" },
  };

export const MONTHLY_PLAN_COINS = { deluxe: 10, vip: 25 } as const;

export const FREE_FEATURES = [
  "Create your profile and get ID verified",
  "Trade Verified badge for trade pros",
  "Browse and like up to 25 profiles a day",
  "Get matches",
  '1 free "Viewed you" reveal every day',
  "See when you and your matches share time off",
  "Every safety tool: report, block",
];

export const DELUXE_FEATURES = [
  "Chat with matches who have Deluxe or VIP",
  "Send gifts, voice notes and date invitations in chat",
  "See everyone who viewed you, no blur",
  "See who likes you",
  "Unlimited likes and rewind",
  "Filter by trade, schedule and lifestyle. Search from a travel destination",
  "No ads",
  "10 coins every month",
];

export const VIP_FEATURES = [
  "Everything in Deluxe",
  'Incognito: browse without showing up in "Viewed you"',
  "Priority in matching",
  "VIP badge on your profile",
  "25 coins every month",
];

export const COIN_ACTIONS = [
  { key: "reveal_viewer", label: "Reveal one more person who viewed you", cost: 1 },
  { key: "reveal_like", label: "Reveal one person who liked you", cost: 1 },
  { key: "super_like", label: "Super like: they see you first", cost: 1 },
  { key: "rewind", label: "Undo a pass", cost: 1 },
  { key: "direct_hello", label: "Direct Hello: send one message before you match", cost: 2 },
  { key: "incognito_24h", label: "24 hours of incognito browsing", cost: 2 },
  { key: "boost_30m", label: "30-minute boost in your area", cost: 3 },
  { key: "priority_verification", label: "Same-day trade verification review", cost: 3 },
  { key: "spotlight_1h", label: "Spotlight at the top of Discover for 1 hour", cost: 5 },
  { key: "gift", label: "Send a gift: coffee, hard hat or rose", cost: "1 to 3" },
] as const;

export const GIFTS = {
  gift_coffee: { label: "Coffee", emoji: "☕", cost: 1 },
  gift_hard_hat: { label: "Hard hat", emoji: "⛑️", cost: 2 },
  gift_rose: { label: "Rose", emoji: "🌹", cost: 3 },
} as const;

export const TRADES = [
  "Electrician",
  "Plumber",
  "HVAC technician",
  "Construction",
  "Carpenter",
  "Welder",
  "Lineman",
  "Mechanic",
  "Diesel technician",
  "Firefighter",
  "Truck driver",
  "Heavy equipment operator",
  "Ironworker",
  "Pipefitter",
  "Roofer",
  "Mason",
  "Painter",
  "Landscaper",
  "Machinist",
  "Elevator mechanic",
  "Oil and gas",
  "Warehouse and logistics",
  "Manufacturing",
  "Other trade",
];

export const SCHEDULES: Record<string, string> = {
  early_days: "Early days (up before 6 AM)",
  days: "Day shift",
  nights: "Night shift",
  rotating: "Rotating shifts",
  "24_on_48_off": "24 on, 48 off",
  travel: "Travel work, gone for stretches",
};

export const GOALS: Record<string, string> = {
  long_term: "Long-term relationship",
  marriage: "Marriage",
  open_to_see: "Open, seeing where it goes",
  friends_first: "Friends first",
};

export const KIDS: Record<string, string> = {
  yes: "Wants kids",
  no: "Doesn't want kids",
  open: "Open to kids",
  have_kids: "Has kids",
};

export const PROMPTS = [
  "How I take care of my people",
  "Who raised me",
  "A good week looks like",
  "After a long shift, I",
  "You should know",
];

export const US_STATES =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(
    " ",
  );

export function errorMessage(e: unknown): string {
  const msg =
    e instanceof Error
      ? e.message
      : typeof e === "object" && e && "message" in e
        ? String((e as { message: unknown }).message)
        : String(e);
  if (msg.includes("NOT_ENOUGH_COINS")) return "You need more coins for that.";
  if (msg.includes("DAILY_LIMIT"))
    return "You've used your 25 free likes today. Upgrade to Deluxe for unlimited likes.";
  if (msg.includes("MEMBERSHIP_REQUIRED")) return "You both need Deluxe or VIP to chat.";
  if (msg.includes("ALREADY_CONNECTED")) return "You’re already connected. Open Chats to find your conversation.";
  if (msg.includes("NOT_APPROVED")) return "Your profile is still being reviewed.";
  if (msg.includes("NOTHING_TO_UNDO")) return "There's nothing to undo.";
  if (msg.includes("TOO_MANY_REQUESTS")) return "You’re doing that too often. Wait a little and try again.";
  if (msg.includes("BLOCKED")) return "You can't message this member.";
  return "Something went wrong. Please try again.";
}

/** Current time for server components (kept out of render bodies for the purity lint rule). */
export function nowMs() {
  return Date.now();
}

export function timeAgo(iso: string) {
  const s = (nowMs() - Date.parse(iso)) / 1000;
  return s < 60
    ? "just now"
    : s < 3600
      ? Math.floor(s / 60) + "m ago"
      : s < 86400
        ? Math.floor(s / 3600) + "h ago"
        : Math.floor(s / 86400) + "d ago";
}
