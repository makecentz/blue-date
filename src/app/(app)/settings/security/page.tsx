import Link from "next/link";
import { CameraIcon, LockKeyIcon, ProhibitIcon, ShieldCheckIcon, AddressBookIcon, EyeIcon, EnvelopeSimpleIcon, DeviceMobileIcon } from "@phosphor-icons/react/ssr";
import { requireMember } from "@/lib/session";
import { Row, SettingsHeader, list } from "../Rows";
import { ActivitySwitch, DeleteRequest } from "../Settings";
import { SafetySettings } from "./SafetySettings";

export const metadata = { title: "Account security" };

const panel = "min-w-0 space-y-4 rounded-3xl border border-line bg-white p-5 text-sm leading-relaxed sm:p-6";
const heading = "flex items-center gap-2 text-xl font-extrabold tracking-tight";

export default async function Security() {
  const { profile, user, supabase } = await requireMember();
  const [presence, calls, request] = await Promise.all([
    supabase.from("blue_date_presence").select("show_activity").eq("member_id", profile.id).maybeSingle(),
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
      <SettingsHeader title="Privacy & security" icon={<LockKeyIcon size={21} />} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-5">
          <section className="blue-orbits rounded-[26px] p-5">
            <ShieldCheckIcon size={36} weight="duotone" />
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight">Account protection</h2>
            <p className="mt-1 text-sm">{user.email_confirmed_at ? "Your email is verified." : "Check your sign-in email below."}</p>
          </section>
          <section>
            <h2 className="mb-2 text-lg font-extrabold tracking-tight">Sign-in</h2>
            <div className={list}>
              <Row icon={<EnvelopeSimpleIcon />} label="Sign-in email" hint={user.email} href="#email" />
              <form action="/auth/signout" method="post">
                <Row icon={<DeviceMobileIcon />} label="This device">
                  <button className="min-h-11 text-blue">Sign out</button>
                </Row>
              </form>
            </div>
          </section>
          <section>
            <h2 className="mb-2 text-lg font-extrabold tracking-tight">Visibility</h2>
            <div className={list}>
              <Row icon={<EyeIcon />} label="Activity status" hint="Show when I’m online">
                {presence.error ? <span className="text-xs text-steel">Unavailable</span> : <ActivitySwitch activity={presence.data?.show_activity ?? false} />}
              </Row>
              <Row icon={<ProhibitIcon />} label="Blocked profiles" href="/settings#blocked" />
              <Row icon={<AddressBookIcon />} label="Hidden contacts" href="/settings/contacts" />
            </div>
          </section>
          <Link className="block py-2 text-center text-sm font-bold text-blue" href="#deletion">Request account deletion</Link>
        </div>
        <div className="space-y-6">
          <section className={panel + " scroll-mt-24"} id="email">
            <h2 className={heading}><LockKeyIcon className="text-blue" size={23} /> Sign-in email</h2>
            <p className="break-all font-semibold">{user.email}</p>
            <p>
              Anyone who can open your sign-in link could access your Blue Date profile. Keep your inbox private,
              use two-step verification on your email account and never forward a sign-in link.
            </p>
          </section>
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
