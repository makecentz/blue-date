import { activeMatches } from "@/lib/active-matches";
import { timeAgo } from "@/lib/plans";
import Link from "next/link";
import { RevealGrid, type RevealItem } from "@/components/RevealGrid";
import { btn, Photo } from "@/components/ui";
import { isPaid, requireMember } from "@/lib/session";
import { HeartIcon, ChatCircleDotsIcon, SlidersHorizontalIcon, StarIcon, SealCheckIcon } from "@phosphor-icons/react/ssr";
import { revealLikerAction } from "../actions";

export const metadata = { title: "Likes" };

type Row = {
  liker: string | null;
  revealed: boolean;
  kind: string;
  note: string | null;
  created_at: string;
  display_name: string | null;
  age: number;
  city: string;
  state: string;
  trade: string | null;
  photo: string | null;
};

type Connection = { partner: string; match_id?: string; kind?: string; created_at: string };
type Preview = { id: string; display_name: string; age: number; photos: string[]; city: string; state: string; id_verified: boolean };

export default async function LikesPage({ searchParams }: PageProps<"/likes">) {
  const { supabase, profile: me } = await requireMember();
  const { tab, order } = await searchParams;
  const view = tab === "sent" || tab === "matches" ? tab : "received";
  const { data } = await supabase.rpc("get_likers").throwOnError();
  const rows = (data ?? []) as Row[];
  const paid = isPaid(me);
  rows.sort((a, b) => {
    const priority = order === "super" ? Number(b.kind === "super") - Number(a.kind === "super") : 0;
    return priority || Date.parse(b.created_at) - Date.parse(a.created_at);
  });
  const items: RevealItem[] = rows.map((r) => ({
    key: r.created_at, id: r.liker, revealed: r.revealed, name: r.display_name,
    age: r.age, city: r.city, state: r.state, trade: r.trade, photo: r.photo,
    when: timeAgo(r.created_at), super: r.kind === "super", note: r.revealed ? r.note : null,
  }));

  let connections: Connection[] = [];
  if (view === "sent") {
    const result = await supabase.from("likes").select("partner:likee,kind,created_at")
      .eq("liker", me.id).in("kind", ["like", "super"]).order("created_at", { ascending: false }).limit(100).throwOnError();
    connections = result.data;
  } else if (view === "matches") {
    const result = await activeMatches(supabase);
    if (result.error) throw result.error;
    connections = result.data;
  }
  // Resolve the private IDs only through the viewer's public projection. Hidden profiles stay out.
  const people = connections.length ? (await supabase.from("public_profiles")
    .select("id,display_name,age,photos,city,state,id_verified").in("id", connections.map(c => c.partner))
    .returns<Preview[]>().throwOnError()).data : [];
  const visible = new Map(people.map(p => [p.id, p]));
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Likes you</h1>
        {view === "received" && (
          <details key={String(order)} className="relative z-10">
            <summary aria-label="Sort received likes" className="grid size-11 place-items-center rounded-full border border-line bg-white">
              <SlidersHorizontalIcon size={21} />
            </summary>
            <div className="absolute right-0 mt-2 grid w-48 rounded-2xl border border-line bg-white p-2 text-sm font-bold shadow-card">
              <Link className="rounded-xl p-3 hover:bg-ice" href="/likes">Newest first</Link>
              <Link className="rounded-xl p-3 hover:bg-ice" href="/likes?order=super">Super likes first</Link>
            </div>
          </details>
        )}
      </header>
      <nav aria-label="Likes and matches" className="grid grid-cols-3 rounded-2xl bg-ice p-1 text-center text-[13px] font-bold text-steel">
        {["received","sent","matches"].map((key,i) =>
          <Link key={key} href={"/likes?tab=" + key} aria-current={key === view ? "page" : undefined}
            className="rounded-xl py-3 aria-[current=page]:bg-white aria-[current=page]:text-blue aria-[current=page]:shadow-soft">
            {["Received" + (items.length ? " " + items.length : ""), "Sent", "Matches"][i]}
          </Link>
        )}
      </nav>
      {view === "received" ? <>
        {!paid && items.length > 0 && (
          <div className="blue-orbits flex items-center justify-between gap-3 rounded-3xl p-4">
            <p className="text-sm font-semibold">Reveal one like for a coin, or see them all with Deluxe.</p>
            <Link href="/pricing" className={btn.white + " !px-4 !py-2 text-sm"}>Upgrade</Link>
          </div>
        )}
        <RevealGrid items={items} freeAvailable={false} coins={me.coins} reveal={revealLikerAction}
          emptyText="No new likes yet. Share a little about your days off to give someone a reason to say hello." />
        <div className="flex items-center gap-3 rounded-2xl bg-ice p-4 text-sm text-navy">
          <HeartIcon size={23} className="shrink-0 text-blue" weight="duotone" /> Like someone back to match. Chat opens when you both have Deluxe or VIP.
        </div>
      </> : visible.size ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {connections.map(c => {
            const p = visible.get(c.partner);
            if (!p) return null;
            const Icon = c.match_id ? ChatCircleDotsIcon : c.kind === "super" ? StarIcon : HeartIcon;
            return <Link key={p.id} href={c.match_id ? "/matches/" + c.match_id : "/profile/" + p.id}
              className="relative aspect-[.72] overflow-hidden rounded-[22px] bg-navy text-white shadow-card">
              <Photo name={p.display_name} src={p.photos[0]} className="size-full" />
              <span className="absolute top-3 right-3 rounded-full border border-white/40 bg-black/25 p-2 backdrop-blur-md">
                <Icon size={19} weight="fill" />
              </span>
              <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#031232] to-transparent p-3 pt-14">
                <h2 className="text-lg font-extrabold tracking-tight [overflow-wrap:anywhere]">{p.display_name}, {p.age}
                  {p.id_verified && <SealCheckIcon aria-label="Verified" weight="fill" size={19} className="ml-1 inline text-sky" />}</h2>
                <p className="mt-1 text-xs">{p.city}, {p.state}</p>
              </div>
            </Link>;
          })}
        </div>
      ) : <section className="rounded-3xl border border-line bg-white p-7 text-center shadow-card">
        <HeartIcon size={42} weight="duotone" className="mx-auto mb-4 text-blue" />
        <h2 className="text-xl font-extrabold">{view === "sent" ? "No recent likes to show" : "No active matches yet"}</h2>
        <Link href="/discover" className={btn.primary + " mt-5"}>Discover people</Link>
      </section>}
    </div>
  );
}
