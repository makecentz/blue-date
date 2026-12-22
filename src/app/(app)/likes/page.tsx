import { timeAgo } from "@/lib/plans";
import Link from "next/link";
import { RevealGrid, type RevealItem } from "@/components/RevealGrid";
import { btn } from "@/components/ui";
import { isPaid, requireMember } from "@/lib/session";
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

export default async function LikesPage() {
  const { supabase, profile: me } = await requireMember();
  const { data } = await supabase.rpc("get_likers").throwOnError();
  const rows = (data ?? []) as Row[];
  const paid = isPaid(me);
  const items: RevealItem[] = rows.map((r) => ({
    key: r.created_at,
    id: r.liker,
    revealed: r.revealed,
    name: r.display_name,
    age: r.age,
    city: r.city,
    state: r.state,
    trade: r.trade,
    photo: r.photo,
    when: timeAgo(r.created_at),
    super: r.kind === "super",
    note: r.revealed ? r.note : null,
  }));

  return (
    <div>
      <h1 className="text-3xl tracking-tight font-extrabold sm:text-4xl">Likes you</h1>
      <p className="mt-1 text-sm text-steel">
        {paid ? "Like them back to match." : "Reveal someone for 1 coin, then like them back to match."}
      </p>
      {!paid && items.length > 0 && (
        <div className="bg-blue-gradient my-4 flex items-center justify-between gap-3 rounded-3xl p-4 text-white shadow-card">
          <p className="text-sm font-semibold">See everyone who likes you with Deluxe.</p>
          <Link href="/pricing" className={`${btn.white} !px-4 !py-2 text-sm`}>
            Upgrade
          </Link>
        </div>
      )}
      <RevealGrid
        items={items}
        freeAvailable={false}
        coins={me.coins}
        reveal={revealLikerAction}
        emptyText="No new likes yet. Share a little about your days off to give someone a reason to say hello."
      />
    </div>
  );
}
