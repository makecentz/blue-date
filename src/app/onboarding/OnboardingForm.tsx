"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { prepareProfilePhoto } from "@/lib/prepare-profile-photo";
import { PhotoConsent } from "@/components/PhotoConsent";
import { slots } from "@/lib/profile-details";
import { UserCircleIcon, ImagesIcon, BriefcaseIcon, HeartIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { Button, CheckIcon, ChevronLeft, Field, Photo, XIcon, inputCls } from "@/components/ui";
import { GOALS, KIDS, PROMPTS, SCHEDULES, TRADES, US_STATES } from "@/lib/plans";
import { createProfile, discardSignupPhotos, signupPhotoTickets, type OnboardingInput } from "./actions";

const STEPS = ["About you", "Photos", "Your work", "What matters"] as const;
const GENDERS = [
  { v: "man", l: "Man" },
  { v: "woman", l: "Woman" },
  { v: "nonbinary", l: "Nonbinary" },
] as const;

export function OnboardingForm({ userId, screening }: { userId: string; screening: boolean }) {
  const [screenPhotos, setScreenPhotos] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, start] = useTransition();
  const [f, setF] = useState<OnboardingInput>({
    display_name: "",
    birthdate: "",
    gender: "woman",
    interested_in: [],
    availability: [],
    city: "",
    state: "",
    bio: "",
    photos: [],
    works_trade: false,
    trade: null,
    years_in_trade: null,
    union_member: null,
    schedule: null,
    relationship_goal: null,
    wants_kids: null,
    prompts: {},
    proof_path: null,
    proof_type: "license",
  });
  const set = <K extends keyof OnboardingInput>(k: K, v: OnboardingInput[K]) => setF((s) => ({ ...s, [k]: v }));
  const isMan = f.gender === "man";
  const worksTrade = isMan || f.works_trade;

  // Preview only local, sanitized copies. Abandoning the application leaves no uploaded photos.
  const files = useRef(new Map<string, File>());
  useEffect(() => {
    const localFiles = files.current;
    return () => {
      for (const url of localFiles.keys()) URL.revokeObjectURL(url);
      localFiles.clear();
    };
  }, []);

  async function preparePhoto(file: File) {
    setUploading(true);
    setError(null);
    try {
      const clean = await prepareProfilePhoto(file);
      if (files.current.size >= 9) return;
      const url = URL.createObjectURL(clean);
      files.current.set(url, clean);
      setScreenPhotos(false);
      setF((previous) => ({ ...previous, photos: [...previous.photos, url] }));
    } catch {
      setError("Choose a valid JPG, PNG or WebP image up to 5 MB.");
    } finally {
      setUploading(false);
    }
  }

  function discardPhoto(url: string) {
    files.current.delete(url);
    setScreenPhotos(false);
    URL.revokeObjectURL(url);
    set(
      "photos",
      f.photos.filter((p) => p !== url),
    );
  }

  async function uploadProof(file: File) {
    setUploading(true);
    setError(null);
    const supabase = createClient();
    if (
      !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type) ||
      file.size > 10 * 1024 ** 2
    ) {
      setUploading(false);
      return setError("Choose a photo or PDF under 10 MB.");
    }
    const ext = file.type.split("/")[1];
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("verifications").upload(path, file, { contentType: file.type });
    setUploading(false);
    if (error) return setError("That file didn't upload. Try a photo or PDF under 10 MB.");
    set("proof_path", path);
  }

  function validate(): string | null {
    if (step === 0) {
      if (f.display_name.trim().length < 2) return "Enter your first name.";
      if (!f.birthdate) return "Enter your birthday.";
      const cutoff = new Date();
      cutoff.setFullYear(cutoff.getFullYear() - 18);
      if (new Date(f.birthdate) > cutoff) return "You must be at least 18 to join.";
      if (!f.interested_in.length) return "Choose who you'd like to meet.";
      if (!f.city.trim() || !f.state) return "Enter your city and state.";
    }
    if (step === 1 && !f.photos.length) return "Add at least one clear photo of yourself.";
    if (step === 2) {
      if (worksTrade && !f.trade) return "Choose your trade.";
      if (
        f.years_in_trade !== null &&
        (!Number.isInteger(f.years_in_trade) || f.years_in_trade < 0 || f.years_in_trade > 60)
      )
        return "Enter whole years in the trade, between 0 and 60.";
      if (isMan && !f.proof_path) return "Upload proof of your trade.";
    }
    return null;
  }

  function nextStep() {
    const v = validate();
    if (v) return setError(v);
    setError(null);
    if (step < STEPS.length - 1) {
      window.scrollTo({ top: 0 });
      return setStep(step + 1);
    }
    start(async () => {
      let photos: string[] = [];
      try {
        const tickets = await signupPhotoTickets(f.photos.length);
        if (tickets.length !== f.photos.length) throw new Error("No upload tickets.");
        photos = tickets.map((t) => t.path);
        const storage = createClient().storage.from("blue-date-profiles");
        const uploads = await Promise.allSettled(
          tickets.map(async ({ path, token }, i) => {
            const file = files.current.get(f.photos[i]);
            if (!file) throw new Error("Missing photo.");
            const { error } = await storage.uploadToSignedUrl(path, token, file, { contentType: file.type });
            if (error) throw error;
          }),
        );
        if (uploads.some((result) => result.status === "rejected")) throw new Error("Photo upload failed.");
      } catch {
        setError("We couldn’t upload your photos. Check your connection and try again.");
        if (photos.length) await discardSignupPhotos(photos);
        return;
      }
      const res = await createProfile({
        ...f,
        photos,
        screenPhotos: screening && screenPhotos,
        works_trade: worksTrade,
        proof_path: worksTrade ? f.proof_path : null,
      });
      if (res?.error) {
        setScreenPhotos(false);
        setError(res.error);
        await discardSignupPhotos(photos);
      }
    });
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[.77fr_1.45fr] lg:gap-10">
      <aside className="sticky top-8 hidden rounded-[2rem] bg-navy p-8 text-white lg:block">
        <span className="text-xs font-bold uppercase tracking-widest text-sky">Member application</span>
        <p className="mt-4 text-3xl font-extrabold tracking-tight">Create your profile</p>
        <ol className="my-8 space-y-2">
          {STEPS.map((name, i) => {
            const Icon = [UserCircleIcon, ImagesIcon, BriefcaseIcon, HeartIcon][i];
            return (
              <li
                key={name}
                aria-current={step === i ? "step" : undefined}
                className={
                  "flex items-center gap-3 rounded-2xl p-3 font-bold " +
                  (step === i ? "bg-white/15" : step < i ? "text-white" : "text-white/60")
                }
              >
                <Icon size={22} /> {name} {step > i && <CheckIcon className="ml-auto size-5" />}
              </li>
            );
          })}
        </ol>
        <div className="border-t border-white/20 pt-5 text-sm leading-relaxed text-white/80">
          <ShieldCheckIcon size={26} className="mb-2" />
          Our team reviews each application before members can appear in Discover.
        </div>
      </aside>
      <div className="min-w-0 rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-8">
        <div className="flex items-center gap-3">
          {step > 0 ? (
            <button
              disabled={pending || uploading}
              onClick={() => setStep(step - 1)}
              aria-label="Back"
              className="grid size-10 place-items-center rounded-full bg-white shadow-soft"
            >
              <ChevronLeft className="size-5" />
            </button>
          ) : null}
          <div className="flex flex-1 gap-1.5">
            {STEPS.map((s, i) => (
              <span
                key={s}
                className={`h-1.5 flex-1 rounded-full transition ${i <= step ? "bg-blue" : "bg-line"}`}
              />
            ))}
          </div>
        </div>
        <p className="mt-6 text-sm font-bold text-blue">
          Step {step + 1} of {STEPS.length}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight">{STEPS[step]}</h1>

        <div key={step} className="pop-in mt-6 space-y-5">
          {step === 0 && (
            <>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <Field label="First name">
                  <input
                    className={inputCls}
                    value={f.display_name}
                    onChange={(e) => set("display_name", e.target.value)}
                    maxLength={40}
                  />
                </Field>
                <Field label="Birthday" hint="You must be 18 or older. Only your age is shown.">
                  <input
                    type="date"
                    className={inputCls}
                    value={f.birthdate}
                    onChange={(e) => set("birthdate", e.target.value)}
                  />
                </Field>
              </div>
              <Field label="I am a">
                <Choice
                  options={GENDERS}
                  value={[f.gender]}
                  onToggle={(v) => set("gender", v as OnboardingInput["gender"])}
                />
              </Field>
              {isMan && (
                <p className="rounded-2xl bg-ice p-3 text-xs font-medium text-navy">
                  Men on Blue Date work a trade or blue collar job, and verify it. You&apos;ll add proof in step 3.
                </p>
              )}
              <Field label="I want to meet">
                <Choice
                  options={GENDERS}
                  value={f.interested_in}
                  onToggle={(v) =>
                    set(
                      "interested_in",
                      f.interested_in.includes(v)
                        ? f.interested_in.filter((x) => x !== v)
                        : [...f.interested_in, v],
                    )
                  }
                />
              </Field>
              <div className="grid grid-cols-[1fr_96px] gap-3">
                <Field label="City">
                  <input className={inputCls} value={f.city} onChange={(e) => set("city", e.target.value)} />
                </Field>
                <Field label="State">
                  <select className={inputCls} value={f.state} onChange={(e) => set("state", e.target.value)}>
                    <option value="">--</option>
                    {US_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </Field>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <p className="text-sm text-steel">
                Add up to nine photos. Choose a clear portrait first. Your photos stay on this device until you
                submit. Once our team approves your profile, your photos have public links.
              </p>
              <div className="grid grid-cols-3 gap-3">
                {Array.from({ length: Math.min(9, Math.max(f.photos.length + 1, 3)) }).map((_, i) => {
                  const src = f.photos[i];
                  return src ? (
                    <div key={i} className="relative">
                      <Photo src={src} className="aspect-[4/5] rounded-2xl" />
                      <button
                        onClick={() => discardPhoto(src)}
                        aria-label="Remove photo"
                        className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-ink text-white"
                      >
                        <XIcon className="size-4" />
                      </button>
                      {i === 0 && (
                        <span className="absolute bottom-2 left-2 rounded-full bg-blue px-2 py-0.5 text-[10px] font-bold text-white">
                          Main
                        </span>
                      )}
                    </div>
                  ) : (
                    <label
                      key={i}
                      className="grid aspect-[4/5] cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-line bg-white text-3xl text-blue transition hover:border-blue hover:bg-ice"
                    >
                      +
                      <input
                        type="file"
                        aria-label="Add a profile photo"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) void preparePhoto(file);
                        }}
                        disabled={uploading}
                      />
                    </label>
                  );
                })}
              </div>
              {uploading && <p className="text-sm font-semibold text-blue">Preparing photo…</p>}
              <Field label="About me" hint={`${f.bio.length}/600`}>
                <textarea
                  className={`${inputCls} min-h-28`}
                  maxLength={600}
                  value={f.bio}
                  onChange={(e) => set("bio", e.target.value)}
                  placeholder="What should people know about you?"
                />
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              {!isMan && (
                <Field label="Do you work a trade or blue collar job?">
                  <Choice
                    options={[
                      { v: "yes", l: "Yes" },
                      { v: "no", l: "No" },
                    ]}
                    value={[f.works_trade ? "yes" : "no"]}
                    onToggle={(v) => set("works_trade", v === "yes")}
                  />
                </Field>
              )}
              {worksTrade && (
                <>
                  <Field label="Your trade">
                    <select
                      className={inputCls}
                      value={f.trade ?? ""}
                      onChange={(e) => set("trade", e.target.value || null)}
                    >
                      <option value="">Choose your trade</option>
                      {TRADES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Years in the trade">
                      <input
                        type="number"
                        min={0}
                        max={60}
                        className={inputCls}
                        value={f.years_in_trade ?? ""}
                        onChange={(e) =>
                          set("years_in_trade", e.target.value === "" ? null : Number(e.target.value))
                        }
                      />
                    </Field>
                    <Field label="Union member?">
                      <select
                        className={inputCls}
                        value={f.union_member == null ? "" : f.union_member ? "yes" : "no"}
                        onChange={(e) =>
                          set("union_member", e.target.value === "" ? null : e.target.value === "yes")
                        }
                      >
                        <option value="">Prefer not to say</option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </Field>
                  </div>
                  <Field
                    label={
                      isMan
                        ? "Proof of your trade (required)"
                        : "Proof of your trade (for the Trade Verified badge)"
                    }
                    hint="A license, union card, certification, work badge or recent pay stub. Only our membership team sees it."
                  >
                    <div className="flex gap-2">
                      <select
                        className={`${inputCls} !w-40`}
                        value={f.proof_type ?? "license"}
                        onChange={(e) => set("proof_type", e.target.value)}
                      >
                        <option value="license">License</option>
                        <option value="union_card">Union card</option>
                        <option value="certification">Certification</option>
                        <option value="work_badge">Work badge</option>
                        <option value="pay_stub">Pay stub</option>
                        <option value="other">Other</option>
                      </select>
                      <label
                        className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-3 text-sm font-bold transition ${f.proof_path ? "border-blue bg-ice text-blue" : "border-line bg-white text-navy hover:border-blue"}`}
                      >
                        {f.proof_path ? (
                          <>
                            <CheckIcon className="size-4" /> Uploaded
                          </>
                        ) : uploading ? (
                          "Uploading…"
                        ) : (
                          "Upload file"
                        )}
                        <input
                          type="file"
                          aria-label="Add proof of trade"
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          className="sr-only"
                          onChange={(e) => e.target.files?.[0] && uploadProof(e.target.files[0])}
                          disabled={uploading}
                        />
                      </label>
                    </div>
                  </Field>
                </>
              )}
              <Field label="Your schedule">
                <Choice
                  options={Object.entries(SCHEDULES).map(([v, l]) => ({ v, l }))}
                  value={f.schedule ? [f.schedule] : []}
                  onToggle={(v) => set("schedule", v)}
                />
              </Field>
            </>
          )}

          {step === 3 && (
            <>
              <Field label="Looking for">
                <Choice
                  options={Object.entries(GOALS).map(([v, l]) => ({ v, l }))}
                  value={f.relationship_goal ? [f.relationship_goal] : []}
                  onToggle={(v) => set("relationship_goal", v)}
                />
              </Field>
              <Field label="Kids">
                <Choice
                  options={Object.entries(KIDS).map(([v, l]) => ({ v, l }))}
                  value={f.wants_kids ? [f.wants_kids] : []}
                  onToggle={(v) => set("wants_kids", v)}
                />
              </Field>
              <fieldset>
                <legend className="mb-1 text-sm font-bold">When are you free for dates?</legend>
                <p className="mb-3 text-sm text-steel">Optional. Other members see times you have in common.</p>
                <Choice
                  options={slots.map((v) => ({ v, l: v }))}
                  value={f.availability}
                  onToggle={(v) =>
                    set(
                      "availability",
                      f.availability.includes(v) ? f.availability.filter((k) => k !== v) : [...f.availability, v],
                    )
                  }
                />
              </fieldset>
              {PROMPTS.slice(0, 3).map((p) => (
                <Field key={p} label={p}>
                  <textarea
                    className={`${inputCls} min-h-20`}
                    maxLength={300}
                    value={f.prompts[p] ?? ""}
                    onChange={(e) => set("prompts", { ...f.prompts, [p]: e.target.value })}
                  />
                </Field>
              ))}
              {screening && (
                <PhotoConsent application checked={screenPhotos} disabled={pending} onChange={setScreenPhotos} />
              )}
              <p className="rounded-2xl bg-ice p-4 text-sm text-navy">
                Our community values <b>work ethic, respect, loyalty and family</b>. You can add more details and
                conversation starters after approval.
              </p>
            </>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-5 rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
        <Button className="mt-6 w-full" onClick={nextStep} disabled={pending || uploading}>
          {pending ? "Submitting…" : step === STEPS.length - 1 ? "Submit my application" : "Continue"}
        </Button>
      </div>
    </div>
  );
}

function Choice({
  options,
  value,
  onToggle,
}: {
  options: readonly { v: string; l: string }[];
  value: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.v);
        return (
          <button
            type="button"
            key={o.v}
            aria-pressed={on}
            onClick={() => onToggle(o.v)}
            className={`rounded-full px-4 py-2.5 text-sm font-semibold transition active:scale-95 ${on ? "bg-blue text-white shadow-soft" : "bg-white text-navy ring-1 ring-line hover:ring-blue"}`}
          >
            {o.l}
          </button>
        );
      })}
    </div>
  );
}
