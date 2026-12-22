import Link from "next/link";
import { Chip } from "@/components/ui";
import { SCHEDULES, TRADES } from "@/lib/plans";
import { isPaid, requireMember, type PublicProfile } from "@/lib/session";
import { SwipeDeck } from "./SwipeDeck";

export const metadata = { title: "Discover" };

export default async function DiscoverPage(props: PageProps<"/discover">) {
  const sp = await props.searchParams;
  const { supabase, profile: me } = await requireMember();
  const paid = isPaid(me);
  const trade = paid && typeof sp.trade === "string" && TRADES.includes(sp.trade) ? sp.trade : null;
  const schedule = paid && typeof sp.schedule === "string" && sp.schedule in SCHEDULES ? sp.schedule : null;

  const [{ data: seen }, { data: blocked }] = await Promise.all([
    supabase.from("likes").select("likee").eq("liker", me.id),
    supabase.from("blocks").select("blocked").eq("blocker", me.id),
  ]);
  const exclude = new Set([me.id, ...(seen ?? []).map((r) => r.likee), ...(blocked ?? []).map((r) => r.blocked)]);

  let q = supabase
    .from("public_profiles")
    .select("*")
    .in("gender", me.interested_in)
    .contains("interested_in", [me.gender])
    .order("boosted", { ascending: false })
    .order("is_vip", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60);
  if (trade) q = q.eq("trade", trade);
  if (schedule) q = q.eq("schedule", schedule);
  if (sp.overlap === "yes") {
    const { data: shared } = await supabase.rpc("shared_times").throwOnError();
    const ids = (shared as { member: string }[]).map(row => row.member);
    q = ids.length ? q.in("id", ids) : q.limit(0);
  }
  const { data } = await q;
  const profiles = ((data ?? []) as PublicProfile[]).filter((p) => !exclude.has(p.id)).slice(0, 30);

  return (
    <div>
      <div className="mb-3 flex gap-4 text-sm font-bold text-blue">
        <Link href={sp.overlap === "yes" ? "/discover" : "/discover?overlap=yes"}>
          {sp.overlap === "yes" ? "Show everyone" : "Free at the same time"}
        </Link>
        <Link href="/account">Set availability</Link>
      </div>
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-sm text-steel">Near {me.city}, {me.state}</p>
          <h1 className="text-2xl font-extrabold">Discover</h1>
        </div>
      </div>
      <div className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {paid ? (
          <>
            <Link href="/discover"><Chip active={!trade && !schedule}>All</Chip></Link>
            {Object.entries(SCHEDULES).map(([k, v]) => (
              <Link key={k} href={`/discover?schedule=${k}`}><Chip active={schedule === k} className="whitespace-nowrap">{v}</Chip></Link>
            ))}
            {TRADES.slice(0, 10).map((t) => (
              <Link key={t} href={`/discover?trade=${encodeURIComponent(t)}`}><Chip active={trade === t} className="whitespace-nowrap">{t}</Chip></Link>
            ))}
          </>
        ) : (
          <Link href="/pricing" className="flex gap-2">
            {["Trade", "Schedule", "Values", "Distance"].map((f) => (
              <Chip key={f} className="whitespace-nowrap">🔒 {f}</Chip>
            ))}
            <Chip active className="whitespace-nowrap">Unlock filters with Deluxe</Chip>
          </Link>
        )}
      </div>
      <SwipeDeck profiles={profiles} me={{ name: me.display_name, photo: me.photos[0] }} coins={me.coins} />
    </div>
  );
}
