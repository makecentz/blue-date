"use client";

import { Field, inputCls } from "@/components/ui";
import { displayTime, panel, primary, quiet, secondary, useChange, useZone } from "@/app/(app)/plans/Schedule";
import { manageCommunity } from "./actions";

const labels = {
  date_invites: "New date invitations",
  rsvps: "New event RSVPs",
  event_publishing: "Publish events",
};
export type Settings = { key: keyof typeof labels; enabled: boolean };
export type Listing = {
  id: string;
  title: string;
  city: string;
  state: string;
  venue: string;
  starts_at: string;
  capacity: number;
  cancelled: boolean;
  blue_date_rsvps: { count: number }[];
};
type City = { city: string; state: string };

function CityFields() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
      <Field label="City">
        <input className={inputCls} name="city" required maxLength={80} />
      </Field>
      <Field label="State">
        <input
          className={inputCls + " uppercase"}
          name="state"
          placeholder="PA"
          required
          pattern="[A-Za-z]{2}"
          maxLength={2}
        />
      </Field>
    </div>
  );
}

function PublishEvent() {
  const { pending, save, status } = useChange();
  const zone = useZone();
  return (
    <form
      className={panel + " space-y-4"}
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const payload = new FormData(form);
        payload.set("starts_at", new Date(String(payload.get("starts_at"))).toISOString());
        save(
          () => manageCommunity("publishEvent", payload),
          "Event published.",
          () => form.reset(),
        );
      }}
    >
      <h2 className="text-xl font-extrabold">Publish a singles event</h2>
      <p className="text-sm text-steel">Details will be visible to all approved members. Use a public venue.</p>
      <Field label="Event title">
        <input className={inputCls} name="title" required minLength={3} maxLength={90} />
      </Field>
      <Field label="Venue and street address">
        <input className={inputCls} name="venue" required minLength={3} maxLength={160} />
      </Field>
      <CityFields />
      <Field label="Start time" hint={"Enter in your device time zone · " + zone.replaceAll("_", " ")}>
        <input className={inputCls + " min-w-0 appearance-none"} type="datetime-local" name="starts_at" required />
      </Field>
      <Field label="Capacity">
        <input type="number" min={2} max={1000} defaultValue={20} className={inputCls} name="capacity" required />
      </Field>
      <Field label="Event details">
        <textarea className={inputCls} rows={4} name="description" required minLength={10} maxLength={600} />
      </Field>
      <button className={primary} disabled={pending}>
        {pending ? "Saving…" : "Publish event"}
      </button>
      {status}
    </form>
  );
}

function UpcomingEvent({ event }: { event: Listing }) {
  const { pending, save, status } = useChange();
  const zone = useZone();
  return (
    <article className="space-y-1 py-4 text-sm [overflow-wrap:anywhere]">
      <h3 className="font-extrabold">{event.title}</h3>
      <p>{displayTime(event.starts_at, zone)}</p>
      <p>
        {event.venue}, {event.city}, {event.state}
      </p>
      <p className="font-semibold text-steel">
        {event.blue_date_rsvps[0]?.count ?? 0} of {event.capacity} spots booked
      </p>
      {event.cancelled ? (
        <p className="font-bold">Cancelled</p>
      ) : (
        <details className="mt-2">
          <summary className="cursor-pointer font-bold text-blue">Cancel event</summary>
          <p className="my-3">
            This cannot be undone. Attendees will see the cancellation in Events. No email will be sent.
          </p>
          <button
            className={quiet}
            disabled={pending}
            onClick={() => {
              const form = new FormData();
              form.set("id", event.id);
              save(() => manageCommunity("cancelEvent", form), "Event cancelled.");
            }}
          >
            Confirm cancellation
          </button>
        </details>
      )}
      {status}
    </article>
  );
}

function OwnerTools({ settings, holds }: { settings: Settings[]; holds: City[] }) {
  const flags = useChange();
  const launch = useChange();
  return (
    <>
      <section className={panel}>
        <h2 className="text-xl font-extrabold">Community features</h2>
        <p className="mt-2 text-sm text-steel">
          Existing plans and bookings can still be managed when new activity is paused.
        </p>
        {settings.map(({ key, enabled }) => (
          <div key={key} className="mt-4 flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">{labels[key]}</span>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={labels[key]}
              disabled={flags.pending}
              className={enabled ? primary : quiet}
              onClick={() => {
                const form = new FormData();
                form.set("key", key);
                form.set("enabled", String(!enabled));
                flags.save(() => manageCommunity("setCommunityFeature", form), "Settings updated.");
              }}
            >
              {enabled ? "On" : "Off"}
            </button>
          </div>
        ))}
        {flags.status}
      </section>
      <section className={panel}>
        <h2 className="text-xl font-extrabold">City launches</h2>
        <p className="mt-2 text-sm leading-relaxed">
          Pause new profile creation for a specific city and state. City names must match exactly, ignoring
          capitalization. Existing members keep access.
        </p>
        <form
          className="my-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const data = new FormData(form);
            launch.save(
              () => manageCommunity("holdCity", data),
              "New profiles paused.",
              () => form.reset(),
            );
          }}
        >
          <CityFields />
          <button className={quiet} disabled={launch.pending}>
            Pause new profiles
          </button>
        </form>
        {launch.status}
        {!holds.length ? (
          <p className="text-sm text-steel">All cities are open.</p>
        ) : (
          holds.map(({ city, state }) => (
            <div key={city + state} className="flex items-center justify-between gap-3 py-2">
              <span className="text-sm font-bold capitalize [overflow-wrap:anywhere]">
                {city}, {state}
              </span>
              <button
                className={secondary}
                disabled={launch.pending}
                onClick={() => {
                  const data = new FormData();
                  data.set("city", city);
                  data.set("state", state);
                  launch.save(() => manageCommunity("openCity", data), "City reopened.");
                }}
              >
                Reopen
              </button>
            </div>
          ))
        )}
      </section>
    </>
  );
}

export function CommunityControls({
  owner,
  listings,
  settings,
  holds,
}: {
  owner: boolean;
  listings: Listing[];
  settings: Settings[];
  holds: City[];
}) {
  const publishing = settings.find((s) => s.key === "event_publishing")?.enabled;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="min-w-0">
        {publishing ? <PublishEvent /> : <p className={panel}>New events are paused by the owner.</p>}
      </div>
      <div className="min-w-0 space-y-5">
        <section className={panel}>
          <h2 className="text-xl font-extrabold">Upcoming events</h2>
          {listings.length ? (
            <div className="divide-y divide-line">
              {listings.map((event) => (
                <UpcomingEvent event={event} key={event.id} />
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-steel">No upcoming events scheduled.</p>
          )}
        </section>
        {owner && <OwnerTools settings={settings} holds={holds} />}
      </div>
    </div>
  );
}
