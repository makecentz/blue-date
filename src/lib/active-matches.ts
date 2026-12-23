import type { requireMember } from "./session";

type MemberDb = Awaited<ReturnType<typeof requireMember>>["supabase"];
type Conversation = { partner: string; match_id: string; created_at: string };

// Both checks use the signed-in member's client. Direct Hellos are valid
// conversations, but only a mutual like belongs on the match surfaces.
export async function activeMatches(db: MemberDb) {
  const [inbox, mutual] = await Promise.all([
    db.rpc("blue_date_inbox").select("partner,match_id,created_at:matched_at")
      .eq("archived", false).order("matched_at", { ascending: false }),
    db.from("matches").select("id").eq("paid_open", false).order("created_at", { ascending: false }),
  ]);
  const ids = new Set((mutual.data ?? []).map(row => row.id));
  const conversations: Conversation[] = Array.isArray(inbox.data) ? inbox.data : [];
  return {
    data: conversations.filter(row => ids.has(row.match_id)),
    error: inbox.error ?? mutual.error,
  };
}
