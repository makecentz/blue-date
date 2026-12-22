import Link from "next/link";
import { CameraIcon, LockKeyIcon, UserMinusIcon } from "@phosphor-icons/react/ssr";
import { requireMember } from "@/lib/session";
import { btn } from "@/components/ui";
import { DeleteRequest } from "../Settings";
import { SafetySettings } from "./SafetySettings";

export const metadata = { title: "Account security" };

const panel = "min-w-0 space-y-4 rounded-3xl border border-line bg-white p-5 text-sm leading-relaxed sm:p-6";
const heading = "flex items-center gap-2 text-xl font-extrabold tracking-tight";

export default async function Security() {
  const { profile, user, supabase } = await requireMember();
  const [calls, request] = await Promise.all([
    supabase.from("blue_date_call_preferences").select("receive_calls").eq("member", profile.id).maybeSingle(),
    supabase
      .from("support_cases")
      .select("id")
      .eq("member", profile.id)
      .eq("topic", "Deletion")
      .is("response", null)
      .limit(1),
  ]);
  return (
    <div className="space-y-6">
      <Link className="text-sm font-bold text-blue" href="/settings">
        Back to settings
      </Link>
      <h1 className="text-3xl font-extrabold tracking-tight">Account security</h1>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className={panel}>
            <h2 className={heading}>
              <LockKeyIcon className="text-blue" size={23} /> Sign-in email
            </h2>
            <p className="break-all font-semibold">{user.email}</p>
            <p>
              Anyone who can open your sign-in link could access your Blue Date profile. Keep your inbox private,
              use two-step verification on your email account and never forward a sign-in link.
            </p>
            <form action="/auth/signout" method="post">
              <button className={btn.outline}>Sign out on this device</button>
            </form>
          </section>
          <section className={panel}>
            <h2 className={heading}>
              <UserMinusIcon className="text-blue" size={23} /> Hidden contacts
            </h2>
            <p>Hide people you know by email. Manage this separately from your blocked member list.</p>
            <Link className="block font-bold text-blue" href="/settings/contacts">
              Manage hidden contacts
            </Link>
            <Link className="block font-bold text-blue" href="/settings#privacy">
              Manage blocked members
            </Link>
          </section>
        </div>
        <div className="space-y-6">
          <section className={panel}>
            <h2 className={heading}>
              <CameraIcon className="text-blue" size={23} /> Calls and shared media
            </h2>
            {calls.error ? (
              <p role="alert">Couldn’t load call settings.</p>
            ) : (
              <SafetySettings accepts={calls.data?.receive_calls ?? true} />
            )}
          </section>
          <section id="deletion" className={panel + " scroll-mt-24"}>
            <h2 className={heading}>Your data</h2>
            <a download className="block font-bold text-blue" href="/settings/export">
              Download account data
            </a>
            <p>
              Request removal of your Blue Date profile through Support. Subscription cancellation is separate.
              Your profile stays visible until review unless access is restricted.
            </p>
            {request.error ? (
              <Link className="font-bold text-blue" href="/support?topic=Deletion">
                Open a deletion case
              </Link>
            ) : (
              <DeleteRequest openRequest={Boolean(request.data?.length)} />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
