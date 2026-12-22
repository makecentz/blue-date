"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { btn, Field, inputCls, Photo } from "@/components/ui";
import { choices, fields, interests, prompts, slots, type Details } from "@/lib/profile-details";
import type { Profile } from "@/lib/session";
import { GOALS, KIDS, SCHEDULES, US_STATES } from "@/lib/plans";
import { editProfile } from "../profile-actions";

const section = "scroll-mt-24 rounded-3xl border border-line bg-white p-5 sm:p-7 space-y-5";
const heading = "text-xl font-extrabold tracking-tight";
const select =
  "rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold has-checked:border-blue has-checked:bg-ice has-checked:text-blue has-focus-visible:ring-2 cursor-pointer transition";

function multiple(keys: string[], field: string, selected: string[]) {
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

export default function Editor({ member: m, details: d }: { member: EditorProfile; details: Details | null }) {
  const [photos, setPhotos] = useState(m.photos);
  const [message, action, busy] = useActionState(editProfile, "");
  const parts = ["Basics", "Photos", "Interests", "Lifestyle", "Prompts", "Schedule"];
  return (
    <form action={action} className="grid items-start gap-6 lg:grid-cols-[190px_minmax(0,1fr)]">
      <nav className="flex flex-wrap gap-1 lg:sticky lg:top-24 lg:flex-col lg:items-stretch">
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
                defaultValue={d?.occupation ?? ""}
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
            <textarea className={inputCls} name="bio" rows={4} maxLength={600} defaultValue={m.bio ?? ""} />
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
          {multiple(interests, "interests", d?.interests ?? [])}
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
              <select name="relationship_goal" className={inputCls} defaultValue={m.relationship_goal ?? ""}>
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
            <select name="schedule" className={inputCls} defaultValue={m.schedule ?? ""}>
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
          {multiple(slots, "slot", m.availability)}
        </section>
        <div className="sticky bottom-24 flex flex-wrap items-center justify-end gap-3 rounded-3xl border border-line bg-white p-3 shadow-card lg:bottom-3">
          {message && (
            <p role="alert" className="w-full text-sm text-red-600">
              {message}
            </p>
          )}
          <Link href="/account" className={btn.ghost}>
            Cancel
          </Link>
          <button className={btn.primary} disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
