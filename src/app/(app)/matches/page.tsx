import Link from "next/link";
import { ChatIcon, Photo } from "@/components/ui";
import { requireMember, type PublicProfile } from "@/lib/session";

export const metadata = { title: "Chats" };

export default async function MatchesPage() {
  const { supabase, profile: me } = await requireMember();
  const { data: matches } = await supabase
    .from("matches")
    .select("id, user_a, user_b, created_at")
    .or(`user_a.eq.${me.id},user_b.eq.${me.id}`)
    .order("created_at", { ascending: false })
    .limit(100);
  const others = (matches ?? []).map((m) => (m.user_a === me.id ? m.user_b : m.user_a));
  const [{ data: people }, { data: msgs }, { data: blocked }] = await Promise.all([
    others.length ? supabase.from("public_profiles").select("id, display_name, photos, trade, age").in("id", others) : Promise.resolve({ data: [] }),
    (matches ?? []).length
      ? supabase.from("messages").select("match_id, body, sender, created_at, gift").in("match_id", (matches ?? []).map((m) => m.id)).order("created_at", { ascending: false }).limit(500)
      : Promise.resolve({ data: [] }),
    supabase.from("blocks").select("blocked").eq("blocker", me.id),
  ]);
  const blockedSet = new Set((blocked ?? []).map((b) => b.blocked));
  const byId = new Map((people as PublicProfile[] | null ?? []).map((p) => [p.id, p]));
  const lastByMatch = new Map<string, { body: string; sender: string; created_at: string }>();
  for (const m of msgs ?? []) if (!lastByMatch.has(m.match_id)) lastByMatch.set(m.match_id, m);

  const rows = (matches ?? [])
    .map((m) => {
      const otherId = m.user_a === me.id ? m.user_b : m.user_a;
      return { match: m, other: byId.get(otherId), last: lastByMatch.get(m.id) };
    })
    .filter((r) => r.other && !blockedSet.has(r.other.id));
  const fresh = rows.filter((r) => !r.last);
  const convos = rows.filter((r) => r.last).sort((a, b) => (b.last!.created_at > a.last!.created_at ? 1 : -1));

  return (
    <div>
      <h1 className="text-2xl font-extrabold">Chats</h1>
      {fresh.length > 0 && (
        <section className="mt-4">
          <h2 className="text-sm font-bold text-steel">New matches</h2>
          <div className="-mx-5 mt-3 flex gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
            {fresh.map(({ match, other }) => (
              <Link key={match.id} href={`/matches/${match.id}`} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
                <span className="bg-blue-gradient rounded-full p-[3px]">
                  <Photo src={other!.photos[0]} name={other!.display_name} className="size-16 rounded-full ring-2 ring-white" />
                </span>
                <span className="w-full truncate text-center text-xs font-semibold">{other!.display_name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <section className="mt-5">
        <h2 className="text-sm font-bold text-steel">Messages</h2>
        {convos.length === 0 ? (
          <div className="mt-3 rounded-[var(--radius-card)] bg-white p-8 text-center shadow-card">
            <span className="bg-blue-gradient mx-auto grid size-14 place-items-center rounded-full text-white"><ChatIcon className="size-7" /></span>
            <p className="mt-3 text-sm text-steel">{fresh.length ? "Say hi to a new match to get things going." : "Match with someone on Discover to start chatting."}</p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[var(--radius-card)] bg-white shadow-card">
            {convos.map(({ match, other, last }) => (
              <li key={match.id}>
                <Link href={`/matches/${match.id}`} className="flex items-center gap-3 p-4 transition hover:bg-mist">
                  <Photo src={other!.photos[0]} name={other!.display_name} className="size-14 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{other!.display_name}</p>
                    <p className="truncate text-sm text-steel">{last!.sender === me.id ? "You: " : ""}{last!.body}</p>
                  </div>
                  <span className="text-[11px] text-steel">{new Date(last!.created_at).toLocaleDateString()}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
