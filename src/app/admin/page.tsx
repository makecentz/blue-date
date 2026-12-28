import Link from "next/link";
import { ProfileMediaReview } from "@/components/ProfileMediaReview";
import { ProviderControls } from "@/components/ProviderControls";
import { reviewHints } from "@/lib/photo-screening";
import { applicationPreviews } from "@/lib/profile-media";
import { notFound } from "next/navigation";
import { Photo, btn, inputCls } from "@/components/ui";
import { Workspace } from "@/components/Workspace";
import { nowMs } from "@/lib/plans";
import { getStaffSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { Mfa } from "./Mfa";
import {
  changeRole,
  handleCase,
  viewProof,
  createCreator,
  markCommissionsPaid,
  resolveReport,
  reviewProfile,
  reviewTrade,
  setTradeVerified,
} from "./actions";

export const metadata = { title: "Admin" };

const usd = (c: number) => `$${(c / 100).toFixed(2)}`;

export default async function AdminPage(props: PageProps<"/admin">) {
  const { staff: profile, needsMfa } = await getStaffSession();
  if (!profile) notFound();
  if (needsMfa) return <Mfa />;
  const db = createServiceClient();
  const owner = profile.staff_role === "owner";
  const moderate = owner || profile.staff_role === "moderator";
  const finance = owner || profile.staff_role === "finance";
  const support = owner || profile.staff_role === "support";
  const { data: staff } = await db
    .from("profiles")
    .select("id,display_name,staff_role")
    .eq("is_admin", true)
    .throwOnError();
  const term = String((await props.searchParams).q ?? "")
    .trim()
    .slice(0, 80);
  const search = db
    .from("profiles")
    .select("id,display_name,status,tier,coins,stripe_customer_id,works_trade,trade_verified")
    .eq("is_admin", false);
  if (/^[a-f0-9-]{36}$/i.test(term)) search.eq("id", term);
  else search.ilike("display_name", "%" + term + "%");
  const { data: members } = await search.limit(12).throwOnError();
  const { data: cases } = await db
    .from("support_cases")
    .select("*")
    .is("response", null)
    .order("created_at")
    .limit(50)
    .throwOnError();
  const { data: history } = await db
    .from("staff_log")
    .select("*")
    .neq("operation", "photoCheckRequest")
    .neq("operation", "photoCheckResult")
    .order("id", { ascending: false })
    .limit(30)
    .throwOnError();
  const receipt = String((await props.searchParams).receipt ?? "").trim();
  const ledger = db
    .from("coin_ledger")
    .select("*")
    .not("ref", "is", null)
    .order("id", { ascending: false })
    .limit(30);
  if (receipt) ledger.eq("ref", receipt);
  const { data: receipts } = await ledger.throwOnError();

  const [
    { data: pending },
    { data: trades },
    { data: reports },
    { data: creators },
    { data: commissions },
    { data: apps },
  ] = await Promise.all([
    db
      .from("profiles")
      .select("id, display_name, gender, id_verified, trade_verified, works_trade, city, state, trade, bio, photos, created_at")
      .eq("status", "pending")
      .order("created_at")
      .limit(50),
    db
      .from("trade_verifications")
      .select("id, user_id, document_path, doc_type, priority, created_at, profiles!user_id(display_name, trade)")
      .eq("status", "pending")
      .order("priority", { ascending: false })
      .order("created_at")
      .limit(50),
    db
      .from("reports")
      .select("id, reported, reason, details, created_at, reviewer, urgent")
      .eq("status", "open")
      .order("urgent", { ascending: false })
      .order("created_at")
      .limit(50),
    db.from("creators").select("id, name, code, commission_rate, active").order("created_at"),
    db
      .from("commissions")
      .select("creator_id, commission_cents, status, available_at")
      .in("status", ["pending", "payable"]),
    db.from("creator_applications").select("*").eq("status", "new").order("created_at").limit(30),
  ]);

  const screening = moderate ? await reviewHints((pending ?? []).flatMap((p) => p.photos)) : null;
  const applications = moderate
    ? await Promise.all(
        (pending ?? []).map(async (p) => ({
          ...p,
          photos: await applicationPreviews(p.id, p.photos),
          flagged: (p.photos as string[]).flatMap((path, i) => screening?.get(path) === "flag" ? [i + 1] : []),
        })),
      )
    : [];

  const now = nowMs();
  const owed = new Map<string, { ready: number; held: number }>();
  for (const c of commissions ?? []) {
    const o = owed.get(c.creator_id) ?? { ready: 0, held: 0 };
    if (new Date(c.available_at).getTime() <= now) o.ready += c.commission_cents;
    else o.held += c.commission_cents;
    owed.set(c.creator_id, o);
  }

  return (
    <Workspace actions={
        <>
          <span className="rounded-full bg-ice px-3 py-2 text-xs font-extrabold text-blue">
            Admin · {profile.staff_role}
          </span>
          <form action="/auth/signout" method="post">
            <button className="text-sm font-bold text-blue">Sign out</button>
          </form>
        </>
      }>
      <main className="mx-auto max-w-6xl space-y-7 py-8">
        <h1 className="text-3xl font-extrabold sm:text-[2.65rem]">Member <span className="text-blue">administration</span></h1>
        {moderate && (
          <nav aria-label="Administration" className="flex flex-wrap gap-3 text-sm font-bold text-blue [&_a]:rounded-full [&_a]:border [&_a]:border-line [&_a]:bg-white [&_a]:px-5 [&_a]:py-3 [&_a]:shadow-card [&_a:hover]:bg-ice">
            <Link href="/admin/community">Manage community</Link>
            {owner && <Link href="/admin/business">Business controls</Link>}
          </nav>
        )}
        {owner && <ProviderControls />}
        <Section title="Member directory">
          <form className="flex gap-2">
            <input className={inputCls} name="q" defaultValue={term} placeholder="Name or member ID" />
            <button className={btn.primary}>Search</button>
          </form>
          {members.map((m) => (
            <div key={m.id} className="rounded-2xl bg-white p-4 text-sm">
              <b>{m.display_name}</b> · {m.status} · {m.tier}
              <p className="break-all text-steel">{m.id}</p>
              {finance && (
                <p>
                  {m.coins} coins ·{" "}
                  {m.stripe_customer_id && (
                    <a
                      className="text-blue underline"
                      href={`https://dashboard.stripe.com/${process.env.STRIPE_SECRET_KEY?.includes("_test_") ? "test/" : ""}customers/${m.stripe_customer_id}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Payments and refunds in Stripe
                    </a>
                  )}
                </p>
              )}
              {moderate && (
                <form action={reviewProfile}>
                  <input type="hidden" name="id" value={m.id} />
                  <button
                    className="font-bold text-blue"
                    name="decision"
                    value={m.status === "approved" ? "banned" : "approved"}
                  >
                    {m.status === "approved" ? "Suspend" : "Approve or reinstate after verification"}
                  </button>
                  {m.works_trade && <> · <TradeButton verified={m.trade_verified} /></>}
                </form>
              )}
            </div>
          ))}
        </Section>
        {support && (
          <Section title="Open support cases">
            {cases.map((c) => (
              <form key={c.id} action={handleCase} className="space-y-2 rounded-2xl bg-white p-4">
                <input type="hidden" name="id" value={c.id} />
                <b>
                  {c.topic} · {c.member}
                </b>
                <p>{c.details}</p>
                <p>{c.assigned ? "Assigned to " + c.assigned : "Unassigned"}</p>
                <textarea
                  className={inputCls}
                  name="response"
                  placeholder="Reply to member and close, or leave blank to claim"
                />
                <button className={btn.primary}>Save case</button>
              </form>
            ))}
          </Section>
        )}
        {moderate && (
          <>
            <ProfileMediaReview />
            <Section title={`Applications to review (${pending?.length ?? 0})`}>
              {applications.map((p) => (
                <div key={p.id} className="flex flex-col gap-4 rounded-3xl bg-white p-4 shadow-soft sm:flex-row">
                  <div className="grid grid-cols-3 gap-2">
                    {(p.photos as string[]).map((src) => (
                      <Photo key={src} src={src} className="h-28 w-20 rounded-2xl" />
                    ))}
                  </div>
                  <div className="flex-1 text-sm">
                    <p className="font-extrabold">
                      {p.display_name} · {p.gender} · {p.city}, {p.state}
                    </p>
                    {p.flagged.length > 0 && (
                      <p className="mt-1 font-bold text-amber">
                        Automated flag on {p.flagged.length === 1 ? "photo" : "photos"} {p.flagged.join(", ")}. Review closely.
                      </p>
                    )}
                    {p.trade && <p className="text-blue">{p.trade}</p>}
                    <p className="mt-1 line-clamp-3 text-steel">{p.bio}</p>
                  </div>
                  <form action={reviewProfile} className="flex flex-col gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <span className="text-xs">
                      {p.id_verified ? "ID verified" : "Waiting for ID"} ·{" "}
                      {p.trade_verified ? "Trade verified" : "Trade unchecked"}
                    </span>
                    <button
                      disabled={!p.id_verified || p.photos.some((url) => !url)}
                      name="decision"
                      value="approved"
                      className={`${btn.primary} !py-2 text-sm`}
                    >
                      Approve
                    </button>
                    <button name="decision" value="rejected" className={`${btn.outline} !py-2 text-sm`}>
                      Reject
                    </button>
                    {p.works_trade && <TradeButton verified={p.trade_verified} />}
                  </form>
                </div>
              ))}
            </Section>

            <Section title={`Trade proof (${trades?.length ?? 0})`}>
              {(trades ?? []).map((t) => {
                const who = t.profiles as unknown as { display_name: string; trade: string } | null;
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-3 rounded-3xl bg-white p-4 text-sm shadow-soft"
                  >
                    <div>
                      <p className="font-extrabold">
                        {who?.display_name} · {who?.trade}{" "}
                        {t.priority && (
                          <span className="ml-1 rounded-full bg-amber px-2 py-0.5 text-[10px]">Priority</span>
                        )}
                      </p>
                      <form action={viewProof} target="_blank">
                        <input type="hidden" name="id" value={t.id} />
                        <button className="font-bold text-blue">Open {t.doc_type.replace("_", " ")}</button>
                      </form>
                    </div>
                    <form action={reviewTrade} className="flex gap-2">
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="user_id" value={t.user_id} />
                      <button name="decision" value="approved" className={`${btn.primary} !px-4 !py-2 text-sm`}>
                        Verify
                      </button>
                      <button name="decision" value="rejected" className={`${btn.outline} !px-4 !py-2 text-sm`}>
                        Reject
                      </button>
                    </form>
                  </div>
                );
              })}
            </Section>

            <Section title={`Open reports (${reports?.length ?? 0})`}>
              {(reports ?? []).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-3xl bg-white p-4 text-sm shadow-soft"
                >
                  <div>
                    <p className="font-extrabold capitalize">{r.reason}</p>
                    <p className="text-steel">{r.details}</p>
                    <p className="text-xs text-steel">
                      {r.created_at.slice(0, 10)} · Member {r.reported} ·{" "}
                      {r.reviewer ? "Assigned to " + r.reviewer : "Unassigned"}
                    </p>
                  </div>
                  <form action={resolveReport} className="flex gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="reported" value={r.reported} />
                    {!r.reviewer && (
                      <button name="action" value="claim" className={btn.outline}>
                        Claim
                      </button>
                    )}
                    <button name="action" value="ban" className={`${btn.primary} !bg-red-600 !px-4 !py-2 text-sm`}>
                      Ban
                    </button>
                    <button name="action" value="dismiss" className={`${btn.outline} !px-4 !py-2 text-sm`}>
                      Dismiss
                    </button>
                  </form>
                </div>
              ))}
            </Section>
          </>
        )}
        {finance && (
          <>
            <Section title="Recent coin receipts">
              <form className="flex gap-2">
                <input
                  className={inputCls}
                  name="receipt"
                  defaultValue={receipt}
                  placeholder="Invoice or Checkout session ID"
                />
                <button className={btn.primary}>Find receipt</button>
              </form>
              {receipts.map((r) => (
                <p key={r.id} className="break-all rounded-xl bg-white p-3 text-sm">
                  {r.ref} · {r.user_id} · {r.delta} coins
                </p>
              ))}
            </Section>
            <Section title="Creators">
              <div className="overflow-hidden rounded-3xl bg-white shadow-soft">
                <table className="w-full text-left text-sm">
                  <thead className="bg-ice text-navy">
                    <tr>
                      <th className="p-3">Creator</th>
                      <th className="p-3">Code</th>
                      <th className="p-3">Rate</th>
                      <th className="p-3">Ready to pay</th>
                      <th className="p-3">On hold</th>
                      <th className="p-3" />
                    </tr>
                  </thead>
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
                              <form action={markCommissionsPaid}>
                                <input type="hidden" name="creator_id" value={c.id} />
                                <button className="text-xs font-bold text-blue underline">Mark paid</button>
                              </form>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <form
                action={createCreator}
                className="grid gap-2 rounded-3xl bg-white p-4 shadow-soft sm:grid-cols-5"
              >
                <input name="name" required placeholder="Name" className={inputCls} />
                <input
                  name="code"
                  required
                  pattern="[a-z0-9-]{2,32}"
                  placeholder="code (e.g. kim)"
                  className={inputCls}
                />
                <input name="email" type="email" placeholder="Their login email (optional)" className={inputCls} />
                <input name="rate" type="number" min={0} max={100} defaultValue={20} className={inputCls} />
                <button className={btn.primary}>Add creator</button>
              </form>
              {(apps ?? []).length > 0 && (
                <div className="rounded-3xl bg-white p-4 text-sm shadow-soft">
                  <p className="font-extrabold">New creator applications</p>
                  <ul className="mt-2 space-y-1">
                    {(apps ?? []).map((a) => (
                      <li key={a.id}>
                        {a.name} · {a.platform} {a.handle} · {a.followers} · {a.email}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Section>
          </>
        )}
        {owner && (
          <Section title="Staff access">
            {staff.map((person) => (
              <p className="break-all text-sm" key={person.id}>
                {person.display_name} · {person.staff_role} · {person.id}
              </p>
            ))}
            <form action={changeRole} className="grid gap-3 rounded-2xl bg-white p-4">
              <label>
                Approved member ID
                <input required className={inputCls} name="id" />
              </label>
              <label>
                Staff permissions
                <select required name="decision" className={inputCls}>
                  <option value="">Choose role</option>
                  <option value="moderator">Moderation and verification</option>
                  <option value="finance">Billing and creators</option>
                  <option value="support">Support cases</option>
                  <option value="remove">Remove staff access</option>
                </select>
              </label>
              <button className={btn.primary}>Update permissions</button>
            </form>
          </Section>
        )}
        {owner && (
          <Section title="Recent staff actions requested">
            {history.map((h) => (
              <p key={h.id} className="break-all text-sm">
                {h.created_at} · {h.actor} · {h.operation} · {h.target} {h.note}
              </p>
            ))}
          </Section>
        )}
      </main>
    </Workspace>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-[26px] border border-line bg-white/60 p-3 sm:p-5">
      <h2 className="text-xl font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

/** Goes inside a form with the member's id. Records a staff check that didn't need an uploaded document. */
function TradeButton({ verified }: { verified: boolean }) {
  return (
    <>
      {/* React drops a button's own name and value when it has a server action. The note also reaches the staff log. */}
      <input type="hidden" name="note" value={verified ? "remove" : "verify"} />
      <button formAction={setTradeVerified} className="min-h-9 text-sm font-bold text-blue">
        {verified ? "Remove trade badge" : "Mark trade verified"}
      </button>
    </>
  );
}
