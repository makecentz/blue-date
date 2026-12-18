import { notFound } from "next/navigation";
import { Logo, Photo, btn, inputCls } from "@/components/ui";
import { nowMs } from "@/lib/plans";
import { getSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { createCreator, markCommissionsPaid, resolveReport, reviewProfile, reviewTrade } from "./actions";

export const metadata = { title: "Admin" };

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;

export default async function AdminPage() {
  const { profile } = await getSession();
  if (!profile?.is_admin) notFound();
  const db = createServiceClient();

  const [{ data: pending }, { data: trades }, { data: reports }, { data: creators }, { data: commissions }, { data: apps }] = await Promise.all([
    db.from("profiles").select("id, display_name, gender, city, state, trade, bio, photos, created_at").eq("status", "pending").order("created_at").limit(50),
    db.from("trade_verifications").select("id, user_id, document_path, doc_type, priority, created_at, profiles(display_name, trade)").eq("status", "pending").order("priority", { ascending: false }).order("created_at").limit(50),
    db.from("reports").select("id, reported, reason, details, created_at").eq("status", "open").order("created_at").limit(50),
    db.from("creators").select("id, name, code, commission_rate, active").order("created_at"),
    db.from("commissions").select("creator_id, commission_cents, status, available_at").in("status", ["pending", "payable"]),
    db.from("creator_applications").select("*").eq("status", "new").order("created_at").limit(30),
  ]);

  const docUrls = new Map<string, string>();
  for (const t of trades ?? []) {
    const { data } = await db.storage.from("verifications").createSignedUrl(t.document_path, 60 * 30);
    if (data) docUrls.set(t.id, data.signedUrl);
  }
  const now = nowMs();
  const owed = new Map<string, { ready: number; held: number }>();
  for (const c of commissions ?? []) {
    const o = owed.get(c.creator_id) ?? { ready: 0, held: 0 };
    if (new Date(c.available_at).getTime() <= now) o.ready += c.commission_cents;
    else o.held += c.commission_cents;
    owed.set(c.creator_id, o);
  }

  return (
    <div className="min-h-dvh bg-mist">
      <div className="mx-auto max-w-5xl space-y-8 px-5 py-6">
        <div className="flex items-center justify-between"><Logo /><span className="rounded-full bg-navy px-3 py-1 text-xs font-bold text-white">Admin</span></div>

        <Section title={`Applications to review (${pending?.length ?? 0})`}>
          {(pending ?? []).map((p) => (
            <div key={p.id} className="flex flex-col gap-4 rounded-3xl bg-white p-4 shadow-soft sm:flex-row">
              <div className="flex gap-2">
                {(p.photos as string[]).slice(0, 3).map((src) => <Photo key={src} src={src} className="h-28 w-20 rounded-2xl" />)}
              </div>
              <div className="flex-1 text-sm">
                <p className="font-extrabold">{p.display_name} · {p.gender} · {p.city}, {p.state}</p>
                {p.trade && <p className="text-blue">{p.trade}</p>}
                <p className="mt-1 line-clamp-3 text-steel">{p.bio}</p>
              </div>
              <form action={reviewProfile} className="flex flex-col gap-2">
                <input type="hidden" name="id" value={p.id} />
                <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" name="id_verified" /> ID checked</label>
                <button name="decision" value="approved" className={`${btn.primary} !py-2 text-sm`}>Approve</button>
                <button name="decision" value="rejected" className={`${btn.outline} !py-2 text-sm`}>Reject</button>
              </form>
            </div>
          ))}
        </Section>

        <Section title={`Trade proof (${trades?.length ?? 0})`}>
          {(trades ?? []).map((t) => {
            const who = t.profiles as unknown as { display_name: string; trade: string } | null;
            return (
              <div key={t.id} className="flex items-center justify-between gap-3 rounded-3xl bg-white p-4 text-sm shadow-soft">
                <div>
                  <p className="font-extrabold">{who?.display_name} · {who?.trade} {t.priority && <span className="ml-1 rounded-full bg-amber px-2 py-0.5 text-[10px]">Priority</span>}</p>
                  <a href={docUrls.get(t.id)} target="_blank" rel="noreferrer" className="font-semibold text-blue underline">Open {t.doc_type.replace("_", " ")}</a>
                </div>
                <form action={reviewTrade} className="flex gap-2">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="user_id" value={t.user_id} />
                  <button name="decision" value="approved" className={`${btn.primary} !px-4 !py-2 text-sm`}>Verify</button>
                  <button name="decision" value="rejected" className={`${btn.outline} !px-4 !py-2 text-sm`}>Reject</button>
                </form>
              </div>
            );
          })}
        </Section>

        <Section title={`Open reports (${reports?.length ?? 0})`}>
          {(reports ?? []).map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 rounded-3xl bg-white p-4 text-sm shadow-soft">
              <div>
                <p className="font-extrabold capitalize">{r.reason}</p>
                <p className="text-steel">{r.details}</p>
                <p className="text-xs text-steel">Member {r.reported.slice(0, 8)}</p>
              </div>
              <form action={resolveReport} className="flex gap-2">
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="reported" value={r.reported} />
                <button name="action" value="ban" className={`${btn.primary} !bg-red-600 !px-4 !py-2 text-sm`}>Ban</button>
                <button name="action" value="dismiss" className={`${btn.outline} !px-4 !py-2 text-sm`}>Dismiss</button>
              </form>
            </div>
          ))}
        </Section>

        <Section title="Creators">
          <div className="overflow-hidden rounded-3xl bg-white shadow-soft">
            <table className="w-full text-left text-sm">
              <thead className="bg-ice text-navy"><tr><th className="p-3">Creator</th><th className="p-3">Code</th><th className="p-3">Rate</th><th className="p-3">Ready to pay</th><th className="p-3">On hold</th><th className="p-3" /></tr></thead>
              <tbody className="divide-y divide-line">
                {(creators ?? []).map((c) => {
                  const o = owed.get(c.id) ?? { ready: 0, held: 0 };
                  return (
                    <tr key={c.id}>
                      <td className="p-3 font-bold">{c.name}</td>
                      <td className="p-3">/r/{c.code}</td>
                      <td className="p-3">{Math.round(Number(c.commission_rate) * 100)}%</td>
                      <td className="p-3">{usd(o.ready)}</td>
                      <td className="p-3 text-steel">{usd(o.held)}</td>
                      <td className="p-3">
                        {o.ready > 0 && (
                          <form action={markCommissionsPaid}><input type="hidden" name="creator_id" value={c.id} /><button className="text-xs font-bold text-blue underline">Mark paid</button></form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <form action={createCreator} className="grid gap-2 rounded-3xl bg-white p-4 shadow-soft sm:grid-cols-5">
            <input name="name" required placeholder="Name" className={inputCls} />
            <input name="code" required pattern="[a-z0-9-]{2,32}" placeholder="code (e.g. kim)" className={inputCls} />
            <input name="email" type="email" placeholder="Their login email (optional)" className={inputCls} />
            <input name="rate" type="number" min={0} max={100} defaultValue={20} className={inputCls} />
            <button className={btn.primary}>Add creator</button>
          </form>
          {(apps ?? []).length > 0 && (
            <div className="rounded-3xl bg-white p-4 text-sm shadow-soft">
              <p className="font-extrabold">New creator applications</p>
              <ul className="mt-2 space-y-1">
                {(apps ?? []).map((a) => <li key={a.id}>{a.name} · {a.platform} {a.handle} · {a.followers} · {a.email}</li>)}
              </ul>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}
