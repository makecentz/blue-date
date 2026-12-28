import { redirect } from "next/navigation";
import { Workspace } from "@/components/Workspace";
import Link from "next/link";
import { getSession } from "@/lib/session";
import { siteUrl } from "@/lib/stripe";

export const metadata = { title: "Creator dashboard" };

const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function CreatorDashboard() {
  const { supabase, user } = await getSession();
  if (!user) redirect("/login?next=/creator");
  const { data: creator } = await supabase.from("creators").select("*").eq("user_id", user.id).maybeSingle();
  if (!creator) redirect("/creators");

  const [{ count: clicks }, { data: commissions }] = await Promise.all([
    supabase.from("referral_clicks").select("*", { count: "exact", head: true }).eq("creator_id", creator.id),
    supabase.from("commissions").select("member_id, commission_cents, status, created_at, kind").eq("creator_id", creator.id).order("created_at", { ascending: false }).limit(500),
  ]);
  const list = commissions ?? [];
  const payingMembers = new Set(list.map((c) => c.member_id)).size;
  const sum = (s: string[]) => list.filter((c) => s.includes(c.status)).reduce((a, c) => a + c.commission_cents, 0);
  const stats = [
    { label: "Link clicks", value: String(clicks ?? 0) },
    { label: "Paying members", value: String(payingMembers) },
    { label: "Pending", value: usd(sum(["pending", "payable"])) },
    { label: "Paid out", value: usd(sum(["paid"])) },
  ];
  const link = `${siteUrl()}/r/${creator.code}`;

  return (
    <Workspace actions={<Link href="/creators">Creator partners</Link>}>
      <main className="mx-auto max-w-4xl py-8 sm:py-12">
        <p className="text-xs font-extrabold tracking-widest text-blue uppercase">Creator dashboard</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-[2.65rem]">Hey, <span className="text-blue">{creator.name}</span></h1>
        <p className="mt-2 text-steel">You earn {Math.round(Number(creator.commission_rate) * 100)}% for {creator.commission_months} months on every member you bring in.</p>
        <div className="blue-orbits mt-6 rounded-[var(--radius-card)] p-6 text-white shadow-card">
          <p className="text-sm text-white/80">Your link</p>
          <p className="mt-1 break-all text-xl font-extrabold">{link}</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-3xl bg-white p-4 shadow-soft">
              <p className="text-xs font-semibold text-steel">{s.label}</p>
              <p className="mt-1 text-xl font-extrabold sm:text-2xl">{s.value}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft">
          <h2 className="border-b border-line px-5 py-3 font-extrabold">Recent earnings</h2>
          {list.length === 0 ? (
            <p className="p-5 text-sm text-steel">No earnings yet. Share your link to get started.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {list.slice(0, 25).map((c, i) => (
                <li key={i} className="flex justify-between px-5 py-3">
                  <span>{new Date(c.created_at).toLocaleDateString()} · {c.kind === "coins" ? "Coin pack" : "Subscription"}</span>
                  <span className="font-bold">{usd(c.commission_cents)} <span className="font-normal text-steel">{c.status}</span></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </Workspace>
  );
}
