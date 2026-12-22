import { TextPage } from "@/components/TextPage";
import { btn, inputCls } from "@/components/ui";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import Link from "next/link";

async function submit(form: FormData) {
  "use server";
  const {supabase, profile} = await getSession();
  if (!profile) redirect("/login?next=/support");
  await supabase.from("support_cases").insert({
    member:profile.id, topic:String(form.get("topic")), details:String(form.get("details")).trim(),
  }).throwOnError();
  redirect("/support");
}

export default async function Support() {
  const {supabase, profile} = await getSession();
  const email = process.env.SUPPORT_EMAIL;
  const cases = profile ? (await supabase.from("support_cases").select("*").order("created_at",{ascending:false}).throwOnError()).data : [];
  return <TextPage title="Contact support">
    {email && <p>Email <a className="text-blue" href={`mailto:${email}`}>{email}</a></p>}
    {!profile ? <Link className="text-blue" href="/login?next=/support">Sign in with a member account to open a case</Link> :
      <form action={submit} className="space-y-3">
        <select className={inputCls} name="topic" aria-label="Request type">
          {["Support","Refund","Appeal","Deletion","Privacy","Safety"].map(t => <option key={t}>{t}</option>)}
        </select>
        <label>Describe your request. For refunds include the receipt ID, amount and date. Leave out card details, ID photos and passwords.
          <textarea required className={inputCls} name="details" maxLength={1500}/>
        </label>
        <button className={btn.primary}>Submit request</button>
        <p>Check this page for replies. To stop renewals, cancel your subscription in Account.</p>
      </form>}
    {cases.map(c => <article className="rounded-2xl bg-white p-5" key={c.id}>
      <b>{c.topic} · {c.created_at.slice(0,10)}</b><p>{c.details}</p><p className="text-blue">{c.response || "Awaiting review"}</p>
    </article>)}
  </TextPage>;
}
