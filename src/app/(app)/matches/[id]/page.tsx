import { notFound } from "next/navigation";
import { requireMember, type PublicProfile } from "@/lib/session";
import { Chat, type Msg } from "./Chat";

export default async function ChatPage(props: PageProps<"/matches/[id]">) {
  const { id } = await props.params;
  const { supabase, profile: me } = await requireMember();
  const { data: match } = await supabase.from("matches").select("id, user_a, user_b").eq("id", id).maybeSingle();
  if (!match) notFound();
  const otherId = match.user_a === me.id ? match.user_b : match.user_a;
  const [{ data: other }, { data: messages }, { data: canMessage }] = await Promise.all([
    supabase.from("public_profiles").select("*").eq("id", otherId).maybeSingle(),
    supabase.from("messages").select("id, sender, body, gift, created_at").eq("match_id", id).order("created_at").limit(500),
    supabase.rpc("can_message", { mid: id }),
  ]);
  if (!other) notFound();
  const { data: overlap } = await supabase.rpc("shared_times").eq("member", otherId).maybeSingle<{ slots: string[] }>();
  return (
    <Chat
      matchId={id}
      meId={me.id}
      other={other as PublicProfile}
      initial={(messages ?? []) as Msg[]}
      canMessage={Boolean(canMessage)}
      slots={overlap?.slots ?? []}
    />
  );
}
