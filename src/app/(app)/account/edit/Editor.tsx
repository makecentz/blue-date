"use client";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { CalendarHeartIcon, CaretRightIcon, HeartIcon, PlusIcon, WrenchIcon } from "@phosphor-icons/react";
import { MemberHeader, softPanel } from "../MemberUI";
import { btn, Field, inputCls, Photo } from "@/components/ui";
import { choices, fields, interests, prompts, slots, type Details } from "@/lib/profile-details";
import type { Profile } from "@/lib/session";
import { GOALS, KIDS, SCHEDULES, US_STATES } from "@/lib/plans";
import { editProfile } from "../profile-actions";

const section = "scroll-mt-24 rounded-3xl border border-line bg-white p-5 sm:p-7 space-y-5";
const heading = "text-xl font-extrabold tracking-tight";
const select =
  "rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold has-checked:border-blue has-checked:bg-blue has-checked:text-white has-focus-visible:ring-2 cursor-pointer transition";

function multiple(keys: string[], field: string, selected: string[], update?: (values: string[]) => void) {
  return (
    <div className="flex flex-wrap gap-2">
      {keys.map((k) => (
        <label key={k} className={select}>
          <input
            type="checkbox"
            name={field}
            className="sr-only"
            value={k}
            defaultChecked={selected.includes(k)}
            onChange={(e) => update?.(e.target.checked ? [...selected, k] : selected.filter(v => v !== k))}
          />
          {field === "interested_in"
            ? ({ man: "Men", woman: "Women", nonbinary: "Nonbinary people" } as Record<string, string>)[k]
            : k}
        </label>
      ))}
    </div>
  );
}

export type EditorProfile = Pick<
  Profile,
  | "photos"
  | "display_name"
  | "trade"
  | "city"
  | "state"
  | "bio"
  | "interested_in"
  | "relationship_goal"
  | "wants_kids"
  | "prompts"
  | "schedule"
  | "availability"
>;

export default function Editor({ member: m, details: d, previewOnly }: { member: EditorProfile; details: Details | null; previewOnly: boolean }) {
  const [photos, setPhotos] = useState(m.photos);
  const [message, save, busy] = useActionState(editProfile, "");
  const [bio, setBio] = useState(m.bio ?? "");
  const [selected, setSelected] = useState(d?.interests ?? []);
  const [work, setWork] = useState(m.schedule ?? "");
  const [goal, setGoal] = useState(m.relationship_goal ?? "");
  const [occupation, setOccupation] = useState(d?.occupation ?? "");
  const [times, setTimes] = useState(m.availability);
  const quickLinks = [
    ["Basics", "My trade", occupation || m.trade || "Choose an occupation", WrenchIcon],
    ["Lifestyle", "Looking for", GOALS[goal] || "Choose your dating goal", HeartIcon],
    ["Schedule", "My schedule", SCHEDULES[work] || times.join(" · ") || "Set your availability", CalendarHeartIcon],
  ] as const;
  const parts = ["Basics", "Photos", "Interests", "Lifestyle", "Prompts", "Schedule"];
  return (
    <form
      action={save}
      onSubmit={(event) => {
        // Keep pending edits in place if the server returns a validation message.
        event.preventDefault();
        if (previewOnly || busy) return;
        const form = new FormData(event.currentTarget);
        startTransition(() => save(form));
      }}
      className="grid items-start gap-6 lg:grid-cols-[190px_minmax(0,1fr)]"
    >
      <div className="lg:col-span-2">
        <MemberHeader
          title="Edit profile"
          action={
            <button type="submit" className="min-h-11 text-sm font-extrabold text-blue disabled:opacity-60" disabled={busy || previewOnly}>
              {busy ? "Saving…" : "Save"}
            </button>
          }
        />
        {previewOnly && <p className="mt-2 text-xs font-semibold text-steel">Preview only. Use Blue Date Beta to save changes.</p>}
        {message && <p role="alert" className="mt-3 rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{message}</p>}
      </div>
      <nav className="hidden flex-wrap gap-1 lg:sticky lg:top-24 lg:flex lg:flex-col lg:items-stretch">
        {parts.map((k) => (
          <a
            key={k}
            className="rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-ice hover:text-blue"
            href={"#" + k}
          >
            {k}
          </a>
        ))}
        <Link href="/assistant" className="rounded-xl px-3 py-2.5 text-sm font-bold text-blue hover:bg-ice">
          Profile coach
        </Link>
      </nav>
      <div className="min-w-0 space-y-5">
        <div className="space-y-5 lg:hidden">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className={heading}>Photos</h2>
              <a href="#Photos" className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-blue">Manage <CaretRightIcon size={14} weight="bold" /></a>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {[0,1,2].map((i) => photos[i] ? (
                <a href="#Photos" key={i}>
                  <Photo src={photos[i]} name={"Photo " + (i+1)} className="aspect-[9/10] rounded-2xl" />
                </a>
              ) : (
                <Link key={i} href="/account/media" aria-label="Open media library to add a photo" className="grid aspect-[9/10] place-items-center rounded-2xl border-2 border-dashed border-blue/30 bg-ice text-blue"><PlusIcon weight="bold" size={23} /></Link>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <h2 className={heading}>About me</h2>
              <a href="#bio" className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-blue">Edit <CaretRightIcon size={14} weight="bold" /></a>
            </div>
            <p className={softPanel + " p-4 text-[15px] leading-relaxed [overflow-wrap:anywhere]"}>{bio || "Add a short introduction."}</p>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <h2 className={heading}>Interests</h2>
              <a href="#Interests" className="inline-flex min-h-10 items-center gap-1 text-sm font-bold text-blue">Edit <CaretRightIcon size={14} weight="bold" /></a>
            </div>
            <div className="flex flex-wrap gap-2">
              {selected.map((key) => <span key={key} className="rounded-full bg-blue px-3 py-2 text-xs font-bold text-white">{key}</span>)}
              {!selected.length && <a href="#Interests" className="rounded-full border border-line bg-white px-4 py-2 text-sm font-bold text-blue">Add interests</a>}
            </div>
          </div>
          <div className={softPanel + " divide-y divide-line px-4 py-1"}>
            {quickLinks.map(([key, title, desc, Icon]) => (
              <a href={"#" + key} key={key} className="flex min-h-16 items-center gap-3 py-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ice text-blue"><Icon size={20} weight="duotone" /></span>
                <span className="min-w-0 flex-1">
                  <b className="block text-sm font-extrabold">{title}</b>
                  <span className="block truncate text-xs text-steel">{desc}</span>
                </span>
                <CaretRightIcon size={17} className="text-steel" />
              </a>
            ))}
          </div>
          <Link href="/assistant" className="block py-2 text-center text-sm font-bold text-blue">Profile coach</Link>
        </div>
        <section id="Basics" className={section}>
          <h2 className={heading}>Basics</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="First name">
              <input
                className={inputCls}
                name="display_name"
                required
                minLength={2}
                maxLength={40}
                defaultValue={m.display_name}
              />
            </Field>
            <Field label="Occupation">
              <input
                className={inputCls}
                name="occupation"
                maxLength={80}
                placeholder={m.trade || "What do you do?"}
                value={occupation} onChange={(event) => setOccupation(event.target.value)}
              />
            </Field>
            <Field label="City">
              <input className={inputCls} name="city" required maxLength={60} defaultValue={m.city} />
            </Field>
            <Field label="State">
              <select className={inputCls} name="state" defaultValue={m.state}>
                {US_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="About me">
            <textarea id="bio" className={inputCls + " scroll-mt-24"} name="bio" rows={4} maxLength={600} value={bio} onChange={(e) => setBio(e.target.value)} />
          </Field>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">I’d like to meet</legend>
            {multiple(["man", "woman", "nonbinary"], "interested_in", m.interested_in)}
          </fieldset>
        </section>
        <section id="Photos" className={section}>
          <h2 className={heading}>Photos</h2>
          <p className="text-sm text-steel">
            Your first photo appears in Discover. Saving removes discarded photos. To add photos, save your changes
            and{" "}
            <Link href="/account/media" className="font-bold text-blue">
              open the media library
            </Link>
            .
          </p>
          {photos.map((url, i) => (
            <div key={url} className="grid grid-cols-[72px_1fr] items-center gap-3 sm:grid-cols-[96px_1fr]">
              <input type="hidden" name="photos" value={url} />
              <Photo src={url} name={"Photo " + (i + 1)} className="aspect-[4/5] rounded-xl" />
              <div className="min-w-0 space-y-1.5">
                <input
                  aria-label={"Caption for photo " + (i + 1)}
                  name={url}
                  defaultValue={d?.captions[url] ?? ""}
                  maxLength={120}
                  placeholder="Add a caption"
                  className={inputCls}
                />
                <div className="flex flex-wrap items-center gap-x-4 text-xs font-bold text-blue">
                  {i === 0 ? (
                    <span>Cover</span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="py-1.5"
                        onClick={() => setPhotos([url, ...photos.filter((p) => p !== url)])}
                      >
                        Make cover
                      </button>
                      {i > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const sorted = [...photos];
                            sorted.splice(i, 1);
                            sorted.splice(i - 1, 0, url);
                            setPhotos(sorted);
                          }}
                        >
                          Move up
                        </button>
                      )}
                    </>
                  )}
                  {photos.length > 1 && (
                    <button
                      type="button"
                      className="py-1.5 text-red-600"
                      onClick={() => setPhotos(photos.filter((p) => p !== url))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          {photos.length < m.photos.length && (
            <button type="button" className="text-sm font-bold text-blue" onClick={() => setPhotos(m.photos)}>
              Restore original photos
            </button>
          )}
        </section>
        <section id="Interests" className={section}>
          <h2 className={heading}>Interests</h2>
          {multiple(interests, "interests", selected, setSelected)}
          <Field label="Languages" hint="Separate with commas">
            <input name="languages" className={inputCls} maxLength={180} defaultValue={d?.languages.join(", ")} />
          </Field>
        </section>
        <section id="Lifestyle" className={section}>
          <h2 className={heading}>Lifestyle</h2>
          <p className="text-sm text-steel">
            These details are optional. Anything you add appears on your profile.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Height in centimeters">
              <input
                type="number"
                min="90"
                max="260"
                name="height_cm"
                className={inputCls}
                defaultValue={d?.height_cm ?? ""}
              />
            </Field>
            {(Object.keys(fields) as (keyof typeof fields)[])
              .filter((k) => k !== "occupation")
              .map((k) => (
                <Field key={k} label={fields[k]}>
                  {choices[k] ? (
                    <select name={k} className={inputCls} defaultValue={d?.[k] ?? ""}>
                      <option value="">Prefer not to say</option>
                      {choices[k].map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : (
                    <input name={k} maxLength={80} className={inputCls} defaultValue={d?.[k] ?? ""} />
                  )}
                </Field>
              ))}
            <Field label="Dating goal">
              <select name="relationship_goal" className={inputCls} value={goal} onChange={(e) => setGoal(e.target.value)}>
                <option value="">Prefer not to say</option>
                {Object.entries(GOALS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Family plans">
              <select name="wants_kids" className={inputCls} defaultValue={m.wants_kids ?? ""}>
                <option value="">Prefer not to say</option>
                {Object.entries(KIDS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>
        <section id="Prompts" className={section}>
          <h2 className={heading}>Prompts</h2>
          {prompts.map((q) => (
            <details key={q} open={Boolean(m.prompts[q])} className="group">
              <summary className="cursor-pointer font-semibold text-navy">{q}</summary>
              <textarea
                name={q}
                aria-label={q}
                maxLength={300}
                className={inputCls + " mt-2"}
                defaultValue={m.prompts[q]}
              />
            </details>
          ))}
          <div className="space-y-3 border-t border-line pt-5">
            <h3 className="font-bold">Ask a poll question</h3>
            <p className="text-sm text-steel">Changing your question or answers resets the vote count.</p>
            {["question", "a", "b"].map((k, i) => (
              <Field key={k} label={["Question", "Option A", "Option B"][i]}>
                <input
                  className={inputCls}
                  maxLength={80}
                  name={k}
                  defaultValue={d?.poll[i]}
                  placeholder={["Our first date should be…", "A quiet coffee", "A sunset walk"][i]}
                />
              </Field>
            ))}
          </div>
        </section>
        <section id="Schedule" className={section}>
          <h2 className={heading}>Schedule</h2>
          <Field label="Work schedule">
            <select name="schedule" className={inputCls} value={work} onChange={(e) => setWork(e.target.value)}>
              <option value="">Prefer not to say</option>
              {Object.entries(SCHEDULES).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <p className="text-sm text-steel">
            Select every time you’re free for dates. Members see times you share. Clear all times to opt out.
          </p>
          {multiple(slots, "slot", times, setTimes)}
        </section>
        <div className="bottom-24 flex lg:sticky flex-wrap items-center justify-end gap-3 rounded-3xl border border-line bg-white p-3 shadow-card lg:bottom-3">
          {message && (
            <p role="alert" className="w-full text-sm text-red-600">
              {message}
            </p>
          )}
          <Link href="/account" className={btn.ghost}>
            Cancel
          </Link>
          <button className={btn.primary + " disabled:opacity-60"} disabled={busy || previewOnly}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
