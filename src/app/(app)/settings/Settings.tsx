"use client";

import Link from "next/link";
import { MemberTheme } from "@/components/MemberShell";
import { useContext, useState, useSyncExternalStore } from "react";
import { BellIcon, EyeIcon, MoonIcon } from "@phosphor-icons/react";
import { Field, inputCls } from "@/components/ui";
import { showBrowserAlert } from "../notifications/browser-alert";
import { categories, browserKey, type Category, type Preferences } from "../notifications/model";
import { useChange, useZone, primary, quiet, panel } from "../plans/Schedule";
import { toggleActivity } from "../preferences";
import { setFeaturePermission, requestDeletion, savePreferences, unblock } from "./actions";

const observe = (refresh: () => void) => {
  window.addEventListener("storage", refresh);
  window.addEventListener("blue-date:alerts", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("blue-date:alerts", refresh);
  };
};
const changed = () => window.dispatchEvent(new Event("blue-date:alerts"));

export function ThemeSwitch() {
  const { dark, toggle } = useContext(MemberTheme);
  return <Switch label="Dark mode" value={dark} onChange={toggle} />;
}

function Switch({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      aria-label={label}
      disabled={disabled}
      className="inline-flex h-10 shrink-0 items-center px-0.5 disabled:opacity-60"
      onClick={() => onChange(!value)}
    >
      <span
        aria-hidden
        className={
          "inline-flex h-6 w-11 items-center rounded-full p-1 transition-colors " +
          (value ? "bg-blue" : "bg-steel/50")
        }
      >
        <span
          className={
            "size-4 rounded-full bg-[#fff] shadow-sm transition-transform " + (value ? "translate-x-5" : "")
          }
        />
      </span>
    </button>
  );
}

function BrowserAlerts({ id }: { id: string }) {
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const on = useSyncExternalStore(
    observe,
    () => {
      try {
        return (
          "Notification" in window &&
          Notification.permission === "granted" &&
          localStorage.getItem(browserKey(id)) === "on"
        );
      } catch {
        return false;
      }
    },
    () => false,
  );
  async function toggle(enable: boolean) {
    setBusy(true);
    try {
      if (enable) {
        if (!("Notification" in window)) return setFeedback("Browser alerts aren’t supported on this device.");
        if ((await Notification.requestPermission()) !== "granted")
          return setFeedback("Browser permission is off. Allow notifications in your browser’s site settings.");
        await showBrowserAlert("test");
      }
      localStorage.setItem(browserKey(id), enable ? "on" : "off");
      changed();
      setFeedback(enable ? "Enabled on this browser." : "Off on this browser.");
    } catch {
      setFeedback("Couldn’t change alerts. Check notification permissions and site storage, then try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="border-t border-line pt-3">
      <div className="flex items-center justify-between gap-3 font-bold">
        Browser alerts
        <Switch label="Browser alerts" value={on} onChange={toggle} disabled={busy} />
      </div>
      <p className="text-sm leading-6 text-steel">
        While Blue Date is open in the background, alerts show the app name without private details.
        Turning this on displays a test notification. For alerts after closing the app, use Background push.
      </p>
      {feedback && (
        <p role="status" className="mt-2 text-sm font-semibold">
          {feedback}
        </p>
      )}
    </div>
  );
}

export function AlertsSettings({
  preferences,
  id,
  digestReady,
}: {
  preferences: Preferences | null;
  id: string;
  digestReady: boolean;
}) {
  const { save, status, pending } = useChange();
  const [selected, setSelected] = useState<Category[]>(
    preferences?.channels ?? (Object.keys(categories) as Category[]),
  );
  const [silence, setSilence] = useState(preferences?.quiet ?? false);
  const [start, setStart] = useState(preferences?.quiet_from.slice(0, 5) ?? "22:00");
  const [end, setEnd] = useState(preferences?.quiet_until.slice(0, 5) ?? "07:00");
  const [digest, setDigest] = useState(preferences?.digest ?? "off");
  const zone = useZone();
  return (
    <section className={panel + " scroll-mt-24 space-y-5"} id="alerts">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
          <BellIcon size={23} className="text-blue" weight="duotone" /> Notifications
        </h2>
        <p className="mt-1 text-sm text-steel">Select which updates appear in your feed and alerts.</p>
      </div>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save(
            () =>
              savePreferences({
                channels: selected,
                quiet: silence,
                quiet_from: start,
                quiet_until: end,
                time_zone: zone,
                digest,
              }),
            "Preferences saved.",
            () => {
              changed();
            },
          );
        }}
      >
        <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {(Object.keys(categories) as Category[]).map((k) => (
            <div
              key={k}
              className="flex items-center justify-between gap-2 border-b border-line py-1 text-sm font-bold"
            >
              {categories[k]}
              <Switch
                label={categories[k]}
                value={selected.includes(k)}
                onChange={(v) => setSelected((old) => (v ? [...old, k] : old.filter((key) => key !== k)))}
              />
            </div>
          ))}
        </div>
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-bold">
              <MoonIcon size={19} className="text-blue" /> Quiet hours
            </span>
            <Switch label="Quiet hours" value={silence} onChange={setSilence} />
          </div>
          {silence && (
            <>
              <p className="mb-3 text-sm leading-6 text-steel">
                Pause browser alerts, background push and email summaries. Saving uses {zone.replaceAll("_", " ")}
                {preferences?.time_zone && preferences.time_zone !== zone
                  ? " instead of the saved zone " + preferences.time_zone.replaceAll("_", " ")
                  : ""}
                .
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="From">
                  <input
                    type="time"
                    required
                    className={inputCls + " min-w-0 appearance-none"}
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </Field>
                <Field label="Until">
                  <input
                    type="time"
                    required
                    className={inputCls + " min-w-0 appearance-none"}
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </Field>
              </div>
              {start === end && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  Choose different start and end times.
                </p>
              )}
            </>
          )}
        </div>
        {(digestReady || (preferences && preferences.digest !== "off")) && (
          <Field label="Email summary" hint={digestReady ? "Only for unread updates. Sign-in emails are separate." : "Email summaries are paused. Select Off to save other changes."}>
            <select
              className={inputCls}
              value={digest}
              onChange={(e) => setDigest(e.target.value as Preferences["digest"])}
            >
              <option value="off">Off</option>
              <option value="daily" disabled={!digestReady}>
                Daily
              </option>
              <option value="weekly" disabled={!digestReady}>
                Weekly
              </option>
            </select>
          </Field>
        )}
        <button className={primary} disabled={pending || (silence && start === end)}>
          {pending ? "Saving…" : "Save preferences"}
        </button>
        {status}
      </form>
      <BrowserAlerts id={id} />
    </section>
  );
}

type Block = { blocked: string; created_at: string };
function BlockEntry({ entry }: { entry: Block }) {
  const { save, pending, status } = useChange();
  return (
    <div className="border-t border-line py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>
          Blocked on {entry.created_at.slice(0, 10)} · ID ending {entry.blocked.slice(-6)}
        </span>
        <button
          className={quiet}
          disabled={pending}
          onClick={() => {
            if (window.confirm("Unblock this member? They may see your profile again."))
              save(
                () => unblock(entry.blocked),
                "Unblocked.",
                () => {
                  changed();
                },
              );
          }}
        >
          Unblock
        </button>
      </div>
      {status}
    </div>
  );
}

export function ActivitySwitch({ activity }: { activity: boolean }) {
  const { save, pending, status } = useChange();
  const [visible, setVisible] = useState(activity);
  return (
    <div className="text-right text-xs">
      <Switch
        label="Show recent activity"
        value={visible}
        disabled={pending}
        onChange={(next) =>
          save(
            async () => ((await toggleActivity(next)) ? null : "Couldn’t update activity status."),
            "Activity preference updated.",
            () => setVisible(next),
          )
        }
      />
      {status}
    </div>
  );
}

export function PrivacyControls({
  activity,
  blocked,
  feature,
}: {
  activity: boolean;
  blocked: Block[];
  feature: boolean | null;
}) {
  const [opted, setOpted] = useState(feature);
  const placement = useChange();
  return (
    <section className={panel + " scroll-mt-24 space-y-4"} id="privacy">
      <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
        <EyeIcon size={22} className="text-blue" /> Privacy
      </h2>
      <div>
        <div className="flex items-center justify-between gap-2 text-sm font-bold">
          Show recent activity
          <ActivitySwitch activity={activity} />
        </div>
        <p className="text-sm leading-6 text-steel">
          Share online and recently active indicators when visible in Discover. Off the Clock availability is
          separate.
        </p>
      </div>
      {opted !== null && (
        <div>
          <div className="flex items-center justify-between gap-2 text-sm font-bold">
            Allow free Discover features
            <Switch
              label="Allow free Discover features"
              value={opted}
              disabled={placement.pending}
              onChange={(next) =>
                placement.save(
                  () => setFeaturePermission(next),
                  "Feature permission updated.",
                  () => setOpted(next),
                )
              }
            />
          </div>
          <p className="text-sm leading-6 text-steel">
            Let the Blue Date team boost your profile in Discover for one hour at no charge. Turning this off ends
            any current complimentary placement.
          </p>
          {placement.status}
        </div>
      )}
      <details id="blocked" className="scroll-mt-24">
        <summary className="cursor-pointer py-2 text-sm font-bold">Blocked members ({blocked.length})</summary>
        {blocked.length ? (
          blocked.map((entry) => <BlockEntry key={entry.blocked} entry={entry} />)
        ) : (
          <p className="text-sm">You haven’t blocked anyone.</p>
        )}
      </details>
    </section>
  );
}

export function DeleteRequest({ openRequest }: { openRequest: boolean }) {
  const [confirm, setConfirm] = useState("");
  const { pending, save, status } = useChange();
  return (
    <div className="border-t border-line pt-4">
      {openRequest ? (
        <p className="text-sm">
          Deletion request submitted.{" "}
          <Link className="font-bold text-blue" href="/support">
            Track your request
          </Link>
        </p>
      ) : (
        <details>
          <summary className="cursor-pointer text-sm font-bold text-red-700">Request profile deletion</summary>
          <p className="my-3 text-sm leading-6">
            Support reviews permanent deletion requests. Your profile stays active until review. Cancel any paid
            membership separately in{" "}
            <Link href="/account" className="font-bold text-blue">
              Account
            </Link>
            .
          </p>
          <Field label="Type DELETE to request removal">
            <input
              value={confirm}
              autoComplete="off"
              className={inputCls}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          <button
            className={quiet + " mt-3 text-red-700"}
            disabled={pending || confirm !== "DELETE"}
            onClick={() => save(() => requestDeletion(confirm), "Request submitted.")}
          >
            Submit deletion request
          </button>
          {status}
        </details>
      )}
    </div>
  );
}
