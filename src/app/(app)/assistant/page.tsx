import { requireMember } from "@/lib/session";
import { topics, type Topic } from "./tools";
import { Coach } from "./Coach";
import { enabled } from "@/lib/ai-controls";

export const metadata = { title: "Dating coach" };

export default async function AssistantPage(props: { searchParams: Promise<{ task?: string | string[] }> }) {
  const { profile } = await requireMember();
  const { task } = await props.searchParams;
  const topic = typeof task === "string" && Object.hasOwn(topics, task) ? (task as Topic) : "bio";
  const limit = profile.tier === "vip" ? 25 : profile.tier === "deluxe" ? 12 : 4;
  return <Coach key={topic} topic={topic} ai={await enabled("coach")} limit={limit} />;
}
