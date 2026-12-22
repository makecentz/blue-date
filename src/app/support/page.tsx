import Link from "next/link";
import { openBillingPortal } from "@/app/pricing/actions";
import { redirect } from "next/navigation";
import { TextPage } from "@/components/TextPage";
import { btn, Field, inputCls } from "@/components/ui";
import { getSession } from "@/lib/session";

export const metadata = { title: "Contact support" };
const topics = new Map([
  ["Support", "General help"],
  ["Refund", "Billing or refund"],
  ["Appeal", "Review a decision"],
  ["Deletion", "Delete my account"],
  ["Privacy", "Privacy or data access"],
  ["Safety", "Report a safety concern"],
]);

async function submit(form: FormData) {
  "use server";
  const { supabase, profile } = await getSession();
  if (!profile) redirect("/login?next=/support");
  const topic = String(form.get("topic") ?? "");
  const details = String(form.get("details") ?? "").trim();
  if (!topics.has(topic) || !details || details.length > 1500) redirect("/support?error=invalid");
  const { error } = await supabase.from("support_cases").insert({ member: profile.id, topic, details });
  if (error) redirect("/support?error=failed");
  redirect("/support?sent=1#cases");
}

export default async function Support(props: PageProps<"/support">) {
  const search = await props.searchParams;
  const { supabase, profile, user } = await getSession();
  const email = process.env.SUPPORT_EMAIL;
  const topic = typeof search.topic === "string" && topics.has(search.topic) ? search.topic : "Support";
  const { data: cases, error } = profile
    ? await supabase
        .from("support_cases")
        .select("id,topic,details,response,created_at")
        .eq("member", profile.id)
        .order("created_at", { ascending: false })
    : { data: [], error: null };
  return (
    <TextPage title="Contact support">
      <p>
        Choose a topic and tell us what happened. Leave out payment card numbers, passwords, verification links and
        ID photos.
      </p>
      {email && (
        <p>
          Email{" "}
          <a className="font-bold text-blue underline" href={"mailto:" + email}>
            {email}
          </a>
        </p>
      )}
      {!profile ? (
        <div className="rounded-2xl bg-mist p-5">
          <p className="mb-4">You’ll need a member profile to open a case and read replies here.</p>
          <Link className={btn.primary} href={user ? "/onboarding" : "/login?next=/support"}>
            {user ? "Complete my profile" : "Sign in"}
          </Link>
        </div>
      ) : (
        <form action={submit} className="space-y-4">
          <Field label="What do you need help with?">
            <select className={inputCls} name="topic" defaultValue={topic}>
              {[...topics].map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Request details"
            hint="For refunds, include your receipt ID, charge date, amount and reason."
          >
            <textarea required className={inputCls} name="details" maxLength={1500} rows={5} />
          </Field>
          {search.error && (
            <p role="alert" className="text-sm font-semibold text-red-600">
              {search.error === "invalid"
                ? "Choose a topic and describe your request."
                : "We couldn’t submit your case. Please try again."}
            </p>
          )}
          <button className={btn.primary}>Submit request</button>
          <p className="text-sm text-steel">
            Check this page for replies. Sending a support request does not cancel subscriptions.
          </p>
        </form>
      )}
      {profile?.stripe_customer_id && (
        <form action={openBillingPortal}>
          <button className="text-sm font-bold text-blue">Manage billing or stop renewal in Stripe</button>
        </form>
      )}
      {profile && (
        <section id="cases" className="scroll-mt-6 space-y-4 border-t border-line pt-3">
          <h2>My requests</h2>
          {search.sent === "1" && (
            <p role="status" className="rounded-xl bg-ice p-3 text-sm font-semibold text-navy">
              Request received. We’ll post the reply here.
            </p>
          )}
          {error ? (
            <p role="alert">Couldn’t load your requests. Try refreshing the page.</p>
          ) : !cases?.length ? (
            <p className="text-sm text-steel">You haven’t opened a support request yet.</p>
          ) : (
            cases.map((c) => (
              <details key={c.id} className="rounded-2xl bg-mist p-4 text-sm">
                <summary className="cursor-pointer font-bold">
                  {topics.get(c.topic) ?? c.topic} · {c.created_at.slice(0, 10)} ·{" "}
                  {c.response ? "Replied" : "Awaiting review"}
                </summary>
                <p className="mt-3 whitespace-pre-line break-words">{c.details}</p>
                {c.response && (
                  <p className="mt-3 whitespace-pre-line break-words rounded-xl bg-white p-4 text-navy">
                    <b className="mb-2 block">Blue Date support</b>
                    {c.response}
                  </p>
                )}
              </details>
            ))
          )}
        </section>
      )}
    </TextPage>
  );
}
