import { timeAgo } from "@/lib/plans";
import Link from "next/link";
import { RevealGrid, type RevealItem } from "@/components/RevealGrid";
import { btn } from "@/components/ui";
import { isPaid, requireMember } from "@/lib/session";
import { revealViewerAction } from "../actions";

export const metadata = { title: "Viewed you" };

type Row = {
  viewer: string | null;
  revealed: boolean;
  viewed_at: string;
  display_name: string | null;
  age: number;
  city: string;
  state: string;
  trade: string | null;
  photo: string | null;
  free_reveal_available: boolean;
};

export default async function ViewedPage({ searchParams }: PageProps<"/viewed">) {
  const history = (await searchParams).tab === "history";
  const { supabase, profile: me } = await requireMember();
  const { data } = await supabase.rpc(history ? "blue_date_history" : "get_viewers").throwOnError();
  const rows = (data ?? []) as Row[];
  const paid = isPaid(me);
  const freeAvailable = !paid && me.last_free_reveal !== new Date().toISOString().slice(0, 10);
  const items: RevealItem[] = rows.map((r) => ({
    key: r.viewed_at,
    id: r.viewer,
    revealed: r.revealed,
    name: r.display_name,
    age: r.age,
    city: r.city,
    state: r.state,
    trade: r.trade,
    photo: r.photo,
    when: timeAgo(r.viewed_at),
  }));
  const hidden = items.filter((i) => !i.revealed).length;

  return (
    <div>
      <h1 className="text-3xl tracking-tight font-extrabold sm:text-4xl">Profile visits</h1>
      <nav className="my-5 flex gap-2 text-sm font-bold">
        <Link
          className={"rounded-full px-4 py-2 " + (!history ? "bg-blue text-white" : "bg-white text-blue")}
          href="/viewed"
        >
          Viewed you
        </Link>
        <Link
          className={"rounded-full px-4 py-2 " + (history ? "bg-blue text-white" : "bg-white text-blue")}
          href="/viewed?tab=history"
        >
          Recently viewed
        </Link>
      </nav>
      <p className="mt-1 text-sm text-steel">
        {history
          ? "Your last 100 profile visits. Private browsing is excluded."
          : paid
            ? "You can see everyone who checked out your profile."
            : `${hidden} hidden. ${freeAvailable ? "Your free reveal for today is ready." : "You've used today's free reveal. Each extra reveal costs 1 coin."}`}
      </p>
      {!history && !paid && items.length > 0 && (
        <div className="bg-blue-gradient my-4 flex items-center justify-between gap-3 rounded-3xl p-4 text-white shadow-card">
          <p className="text-sm font-semibold">See everyone, no blur, with Deluxe.</p>
          <Link href="/pricing" className={`${btn.white} !px-4 !py-2 text-sm`}>
            Upgrade
          </Link>
        </div>
      )}
      <RevealGrid
        items={items}
        freeAvailable={freeAvailable}
        coins={me.coins}
        reveal={revealViewerAction}
        emptyText={
          history
            ? "Profiles you visit will appear here."
            : "No visits yet. Add photos or answer a prompt to help people get to know you."
        }
      />
    </div>
  );
}
