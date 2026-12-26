import { publicPushKey } from "./push-config";
import { BackgroundPush } from "./BackgroundPush";
import Link from "next/link";
import { MemberTitle } from "@/components/MemberTitle";
import { BellIcon, CaretRightIcon, CrownSimpleIcon, DeviceMobileIcon, EyeSlashIcon, LifebuoyIcon, MoonIcon, ShieldCheckIcon, SignOutIcon, SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { createServiceClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/session";
import { canReceiveDigest } from "../notifications/config";
import { type Preferences } from "../notifications/model";
import { IPhoneButton, NotOnIPhone } from "@/components/IPhone";
import { Photo } from "@/components/ui";
import { list, Row } from "./Rows";
import { ThemeSwitch, AlertsSettings, PrivacyControls } from "./Settings";

export const metadata = { title: "Settings" };

export default async function Settings() {
  const pushKey = publicPushKey();
  const { supabase, profile, user } = await requireMember();
  const [prefs, presence, blocks, feature, devices] = await Promise.all([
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
    supabase.from("blue_date_feature_optins").select("member_id").eq("member_id", profile.id).maybeSingle(),
    process.env.SUPABASE_SERVICE_ROLE_KEY
      ? createServiceClient()
          .from("blue_date_push_devices")
          .select("id", { count: "exact", head: true })
          .eq("member_id", profile.id)
      : null,
  ]);
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <MemberTitle group="privacy">Settings</MemberTitle>
        <form action="/auth/signout" method="post">
          <button className="flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-bold">
            <SignOutIcon size={17} /> Sign out
          </button>
        </form>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(18rem,0.9fr)_minmax(0,1.25fr)]">
        <div className="min-w-0 space-y-5">
          <Link href="/account" className={list + " member-wash flex items-center gap-4 divide-none py-5"}>
            <Photo name={profile.display_name} src={profile.photos[0]} className="size-14 shrink-0 rounded-full ring-[3px] ring-ice" />
            <div className="min-w-0 grow">
              <p className="truncate font-extrabold">{profile.display_name}</p>
              <p className="mt-0.5 text-sm text-steel">My profile · {profile.tier === "vip" ? "VIP" : profile.tier === "deluxe" ? "Deluxe" : "Free"}</p>
            </div>
            <CaretRightIcon className="text-steel" />
          </Link>
          <section>
            <h2 className="mb-2.5 text-lg font-extrabold tracking-tight">Preferences</h2>
            <div className={list}>
              <Row icon={<SlidersHorizontalIcon />} label="Discovery filters" href="/discover?filters=open" />
              <Row icon={<BellIcon />} label="Notifications" href="#alerts" />
              <Row icon={<MoonIcon />} label="Dark mode"><ThemeSwitch /></Row>
              <IPhoneButton opens="features" className="block w-full text-left">
                <Row icon={<DeviceMobileIcon />} label="iPhone features" hint="Face ID lock, date check-in and Siri" />
              </IPhoneButton>
            </div>
          </section>
          <section>
            <h2 className="mb-2.5 text-lg font-extrabold tracking-tight">Account</h2>
            <div className={list}>
              <Row icon={<EyeSlashIcon />} label="Hidden contacts" href="/settings/contacts" />
              <Row icon={<ShieldCheckIcon />} label="Privacy & security" href="/settings/security" />
              <Row icon={<CrownSimpleIcon />} label="Membership & billing" href="/pricing" />
              <Row icon={<LifebuoyIcon />} label="Help & safety" href="#help" />
            </div>
          </section>
        </div>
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
            <NotOnIPhone>
              <BackgroundPush publicKey={pushKey} member={profile.id} initialCount={devices?.count ?? null} />
            </NotOnIPhone>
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
          <section id="help" className="scroll-mt-24 rounded-3xl bg-ice p-5 sm:p-6">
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
              <Link href="/terms">Terms of service</Link>
              <Link href="/refunds">Billing and refunds</Link>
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
            <Link href="/delete-account" className="block border-t border-line pt-4 text-sm font-bold text-red-700">
              Delete my account
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
