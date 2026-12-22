import { publicPushKey } from "./push-config";
import { BackgroundPush } from "./BackgroundPush";
import Link from "next/link";
import { ArrowRightIcon, LifebuoyIcon, ShieldCheckIcon, SignOutIcon } from "@phosphor-icons/react/ssr";
import { createServiceClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/session";
import { canReceiveDigest } from "../notifications/config";
import { type Preferences } from "../notifications/model";
import { AlertsSettings, PrivacyControls, DeleteRequest } from "./Settings";

export const metadata = { title: "Settings" };

export default async function Settings() {
  const pushKey = publicPushKey();
  const { supabase, profile, user } = await requireMember();
  const [prefs, presence, blocks, request, feature, devices] = await Promise.all([
    supabase
      .from("blue_date_alert_settings")
      .select("channels,quiet,quiet_from,quiet_until,time_zone,digest")
      .maybeSingle<Preferences>(),
    supabase.from("blue_date_presence").select("show_activity").eq("member_id", profile.id).maybeSingle(),
    supabase
      .from("blocks")
      .select("blocked,created_at")
      .eq("blocker", profile.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("support_cases")
      .select("id")
      .eq("member", profile.id)
      .eq("topic", "Deletion")
      .is("response", null)
      .limit(1),
    supabase.from("blue_date_feature_optins").select("member_id").eq("member_id", profile.id).maybeSingle(),
    process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createServiceClient()
          .from("blue_date_push_devices")
          .select("id", { count: "exact", head: true })
          .eq("member_id", profile.id)
      : null,
  ]);
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Settings</h1>
        <form action="/auth/signout" method="post">
          <button className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-bold">
            <SignOutIcon size={17} /> Sign out
          </button>
        </form>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          {prefs.error ? (
            <p role="alert">Notification settings are unavailable. Refresh to try again.</p>
          ) : (
            <AlertsSettings
              preferences={prefs.data}
              id={profile.id}
              digestReady={!!user.email_confirmed_at && canReceiveDigest(user.email)}
            />
          )}
          {pushKey || devices?.count ? (
            <BackgroundPush publicKey={pushKey} member={profile.id} initialCount={devices?.count ?? null} />
          ) : null}
          {!presence.error && !blocks.error ? (
            <PrivacyControls
              activity={presence.data?.show_activity ?? false}
              blocked={blocks.data ?? []}
              feature={feature.error || profile.is_admin ? null : !!feature.data}
            />
          ) : (
            <p role="alert">Privacy settings couldn’t load. Refresh to try again.</p>
          )}
        </div>
        <div className="min-w-0 space-y-5">
          <section className="rounded-3xl border border-line bg-white p-5 sm:p-6">
            <h2 className="text-xl font-extrabold tracking-tight">Your account</h2>
            <p className="mt-1 text-sm text-steel [overflow-wrap:anywhere]">{user.email}</p>
            <nav className="mt-4 divide-y divide-line">
              {[
                ["Edit profile & schedule", "/account/edit"],
                ["Account security & calls", "/settings/security"],
                ["Hide contacts", "/settings/contacts"],
                ["Membership and billing", "/account"],
                ["Notification center", "/notifications"],
              ].map(([label, url]) => (
                <Link
                  className="flex items-center justify-between gap-3 py-3 text-sm font-bold hover:text-blue"
                  href={url}
                  key={url}
                >
                  {label} <ArrowRightIcon size={16} />
                </Link>
              ))}
            </nav>
          </section>
          <section className="rounded-3xl bg-ice p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-extrabold">
              <ShieldCheckIcon size={22} className="text-blue" /> Safety &amp; support
            </h2>
            <div className="mt-3 grid gap-3 text-sm font-semibold">
              <Link className="hover:underline" href="/safety">
                Dating safety guide
              </Link>
              <Link className="hover:underline" href="/guidelines">
                Community guidelines
              </Link>
              <Link className="hover:underline" href="/privacy">
                Privacy policy
              </Link>
              <Link className="inline-flex items-center gap-2 text-blue hover:underline" href="/support">
                <LifebuoyIcon size={18} /> Get help or file an appeal
              </Link>
            </div>
          </section>
          <section className="space-y-3 rounded-3xl border border-line bg-white p-5 sm:p-6">
            <h2 className="text-xl font-extrabold tracking-tight">Your data</h2>
            <p className="text-sm leading-6">
              Download a private JSON file with your profile, preferences, likes sent, visible sent messages,
              bookings, plans and coin history. Contact Support for other records or media.
            </p>
            <a
              download
              className="inline-flex rounded-full border border-line px-4 py-2 text-sm font-bold text-blue hover:bg-ice"
              href="/settings/export"
            >
              Download my data
            </a>
            {request.error ? (
              <Link className="block text-sm font-bold text-blue" href="/support">
                Manage deletion through Support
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
