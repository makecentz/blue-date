import { requireMember } from "@/lib/session";
import { topics, type Topic } from "./tools";
import { Coach, type Recipient } from "./Coach";
import { enabled } from "@/lib/ai-controls";

export const metadata = { title: "Dating assistant" };

export default async function AssistantPage(props: { searchParams: Promise<{ task?: string | string[]; match?: string }> }) {
  const { supabase, profile } = await requireMember();
  const { task, match } = await props.searchParams;
  const topic = typeof task === "string" && Object.hasOwn(topics, task) ? (task as Topic) : "icebreaker";
  const limit = profile.tier === "vip" ? 25 : profile.tier === "deluxe" ? 12 : 4;
  const [ai, { data }] = await Promise.all([enabled("coach"), supabase.rpc("blue_date_plan_matches")]);
  const matches = ((data ?? []) as Recipient[]).map(({ mid, photo, slots, display_name }) => ({ mid, photo, slots, display_name }));
  const initial = matches.find((m) => m.mid === match)?.mid ?? "";
  return <Coach key={topic + initial} topic={topic} ai={ai} limit={limit} matches={matches} initial={initial} me={profile.id} />;
}
