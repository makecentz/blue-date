"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { prepareProfilePhoto } from "@/lib/prepare-profile-photo";
import { PhotoConsent } from "@/components/PhotoConsent";
import Link from "next/link";
import Image from "next/image";
import heart from "@/components/home/glass-heart.png";
import { AccessFrame } from "@/components/auth/AccessFrame";
import s from "@/components/auth/access.module.css";
import { ProfilePhotos } from "./ProfilePhotos";
import { Availability } from "./Availability";
import { ArrowRightIcon, CalendarBlankIcon, CaretDownIcon, IdentificationCardIcon, LockKeyIcon, MapPinIcon, SunIcon, UserCircleIcon, UserIcon, ImagesIcon, BriefcaseIcon, HeartIcon, ShieldCheckIcon, WrenchIcon } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { Button, CheckIcon, ChevronLeft, Field, inputCls } from "@/components/ui";
import { GOALS, KIDS, PROMPTS, SCHEDULES, TRADES, US_STATES } from "@/lib/plans";
import { createProfile, discardSignupPhotos, signupPhotoTickets, type OnboardingInput } from "./actions";

const STEPS = ["About you", "Photos", "Your work", "What matters"] as const;
const TITLES = ["Let’s start with you", "Show your personality", "When are you free?", "What matters to you?"];
const LEADS = [
  "This is how you’ll appear to other members.",
  "Start with a clear portrait. Add up to nine photos that show what you love.",
  "We’ll highlight people with time off that overlaps yours.",
  "Share your goals and give a match something to ask you about.",
];
const iconInput = inputCls + " h-[52px] pl-12! text-base! font-medium";
const fieldIcon = "pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-steel";
const GENDERS = [
  { v: "man", l: "Man" },
  { v: "woman", l: "Woman" },
  { v: "nonbinary", l: "Nonbinary" },
] as const;

const MATCH_GENDERS = GENDERS.map(({ v, l }) => ({ v, l: v === "man" ? "Men" : v === "woman" ? "Women" : l }));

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

  async function preparePhotos(selection: File[]) {
    if (uploading) return;
    setUploading(true);
    setError(null);
    try {
      for (const file of selection) {
        if (files.current.size >= 9) {
          setError("Your profile has room for nine photos. Remove a photo to add another.");
          break;
        }
        const clean = await prepareProfilePhoto(file);
        const url = URL.createObjectURL(clean);
        files.current.set(url, clean);
        setScreenPhotos(false);
        setF((previous) => ({ ...previous, photos: [...previous.photos, url] }));
      }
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
    if (
      !["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type) ||
      file.size > 10 * 1024 ** 2
    ) {
      setUploading(false);
      return setError("Choose a photo or PDF under 10 MB.");
    }
    try {
      const path = userId + "/" + crypto.randomUUID() + "." + file.type.split("/")[1];
      const { error } = await createClient().storage.from("verifications").upload(path, file, { contentType: file.type });
      if (error) throw error;
      set("proof_path", path);
    } catch {
      setError("That file didn’t upload. Try a photo or PDF under 10 MB.");
    } finally {
      setUploading(false);
    }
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

  const application = (
    <main className="mx-auto grid w-full max-w-6xl items-start gap-6 pt-5 sm:pt-8 lg:grid-cols-[.8fr_1.42fr] lg:gap-14 lg:pt-14 lg:pb-8 xl:gap-20">
      <aside className="sticky top-12 hidden px-3 pt-6 lg:block">
        <span className={s.eyebrow}><UserCircleIcon size={18} weight="duotone" /> Member application</span>
        <p className={s.title}>Create your <span>profile.</span></p>
        <ol className="mt-8 space-y-2">
          {STEPS.map((name, i) => {
            const Icon = [UserCircleIcon, ImagesIcon, BriefcaseIcon, HeartIcon][i];
            return (
              <li
                key={name}
                aria-current={step === i ? "step" : undefined}
                className={
                  "flex items-center gap-4 rounded-3xl p-2.5 pr-5 font-bold transition-colors " +
                  (step === i ? "bg-white text-blue shadow-soft" : step < i ? "text-ink" : "text-steel")
                }
              >
                <span className={"grid size-11 place-items-center rounded-2xl " + (step === i ? "bg-blue-gradient text-white" : "bg-ice text-blue")}>
                  <Icon size={23} weight="duotone" />
                </span>
                {name}
                {step > i && <CheckIcon className="ml-auto size-5 text-blue" />}
              </li>
            );
          })}
        </ol>
        <div className="mt-8 flex items-start gap-3 border-t border-line pt-6 text-sm font-medium leading-relaxed text-steel">
          <ShieldCheckIcon size={25} weight="duotone" className="shrink-0 text-blue" />
          Our team reviews each application before members can appear in Discover.
        </div>
      </aside>
      <div className={s.panel + " mx-auto flex w-full max-w-2xl flex-col lg:max-w-none"}>
        <Image src={heart} alt="" className="absolute -top-8 -right-6 hidden h-auto w-20 rotate-12 drop-shadow-xl xl:block" sizes="80px" />
        <div className="mb-3 flex min-h-11 items-center justify-between gap-2">
          {step > 0 ? (
            <button
              disabled={pending || uploading}
              onClick={() => {
                setError(null);
                window.scrollTo({ top: 0 });
                setStep(step - 1);
              }}
              aria-label="Back"
              className="grid size-11 place-items-center rounded-full border border-line bg-white"
            >
              <ChevronLeft className="size-5" />
            </button>
          ) : (
            <Link href="/" aria-label="Back to welcome" className="grid size-11 place-items-center rounded-full border border-line bg-white">
              <ChevronLeft className="size-5" />
            </Link>
          )}
          <span className="text-base font-extrabold tracking-tight sm:text-lg">{STEPS[step]}</span>
          <span className="text-sm font-extrabold text-blue" aria-label={"Step " + (step + 1) + " of " + STEPS.length}>
            {step + 1} / {STEPS.length}
          </span>
        </div>
        <div className="flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <span key={s} className={"h-[5px] flex-1 rounded-full transition " + (i <= step ? "bg-blue-gradient" : "bg-line")} />
          ))}
        </div>
        <div aria-live="polite">
          <h1 className="mt-6 text-[clamp(1.65rem,7.4vw,2.1rem)] leading-[1.12] font-extrabold tracking-[-.04em] text-balance">{TITLES[step]}</h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-steel">{LEADS[step]}</p>
        </div>
        <div key={step} className="pop-in mt-6 space-y-4">
          {step === 0 && (
            <>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                <Field label="First name">
                  <span className="relative block">
                    <UserIcon className={fieldIcon} size={20} />
                    <input
                      className={iconInput}
                      value={f.display_name}
                      autoComplete="given-name"
                      onChange={(e) => set("display_name", e.target.value)}
                      maxLength={40}
                      placeholder="Your first name"
                    />
                  </span>
                </Field>
                <Field label="Birthday">
                  <span className="relative block">
                    <CalendarBlankIcon className={fieldIcon} size={20} />
                    <input
                      type="date"
                      className={iconInput + " min-w-0"}
                      autoComplete="bday"
                      value={f.birthdate}
                      onChange={(e) => set("birthdate", e.target.value)}
                    />
                  </span>
                </Field>
              </div>
              <Field label="I am">
                <span className="relative block">
                  <IdentificationCardIcon className={fieldIcon} size={20} />
                  <select className={iconInput} value={f.gender} onChange={(e) => set("gender", e.target.value as OnboardingInput["gender"])}>
                    {GENDERS.map(({ v, l }) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </span>
              </Field>
              {isMan && (
                <p className="rounded-2xl bg-ice p-3 text-xs font-medium text-navy">
                  Men on Blue Date work in the trades or a blue-collar job. You’ll add proof in step 3.
                </p>
              )}
              <div>
                <div className="mb-1.5 text-sm font-semibold text-navy">Interested in</div>
                <details className="group">
                  <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-3 rounded-2xl border border-line bg-white px-4 [&::-webkit-details-marker]:hidden">
                    <HeartIcon size={20} className="shrink-0 text-steel" />
                    <span className="flex-1">{MATCH_GENDERS.filter(({ v }) => f.interested_in.includes(v)).map(({ l }) => l).join(", ") || "Choose who to meet"}</span>
                    <CaretDownIcon size={17} className="text-steel group-open:rotate-180" />
                  </summary>
                  <div className="pt-3">
                    <Choice
                      options={MATCH_GENDERS}
                      value={f.interested_in}
                      onToggle={(v) =>
                        set("interested_in", f.interested_in.includes(v) ? f.interested_in.filter((x) => x !== v) : [...f.interested_in, v])
                      }
                    />
                  </div>
                </details>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-3">
                <Field label="City">
                  <span className="relative block">
                    <MapPinIcon className={fieldIcon} size={20} />
                    <input className={iconInput} value={f.city} maxLength={60} placeholder="Your city" autoComplete="address-level2" onChange={(e) => set("city", e.target.value)} />
                  </span>
                </Field>
                <Field label="State">
                  <select className={inputCls + " h-[52px]"} value={f.state} autoComplete="address-level1" onChange={(e) => set("state", e.target.value)}>
                    <option value="">–</option>
                    {US_STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
              </div>
              <p className="flex items-start gap-2 text-[13px] leading-relaxed text-steel">
                <LockKeyIcon size={17} className="mt-0.5 shrink-0" />
                You must be 18 or older. Your profile shows your age and city, never your birthday.
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <ProfilePhotos photos={f.photos} busy={uploading} add={preparePhotos} remove={discardPhoto} reorder={(photos) => set("photos", photos)} />
              {uploading && <p role="status" className="text-sm font-semibold text-blue">Preparing photos…</p>}
              <details open={!!f.bio}>
                <summary className="cursor-pointer text-sm font-bold text-blue">Add a bio (optional)</summary>
                <div className="mt-2">
                  <Field label="About me" hint={f.bio.length + "/600"}>
                    <textarea
                      className={inputCls + " min-h-28"}
                      maxLength={600}
                      value={f.bio}
                      onChange={(e) => set("bio", e.target.value)}
                      placeholder="What should people know about you?"
                    />
                  </Field>
                </div>
              </details>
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
                    <span className="relative block">
                      <WrenchIcon className={fieldIcon} size={20} />
                      <select
                        className={iconInput}
                        value={f.trade ?? ""}
                        onChange={(e) => set("trade", e.target.value || null)}
                      >
                        <option value="">Choose your trade</option>
                        {TRADES.map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </span>
                  </Field>
                </>
              )}
              <Field label="Typical shift">
                <span className="relative block">
                  <SunIcon className={fieldIcon} size={20} />
                  <select className={iconInput} value={f.schedule ?? ""} onChange={(e) => set("schedule", e.target.value || null)}>
                    <option value="">Choose a shift (optional)</option>
                    {Object.entries(SCHEDULES).map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </span>
              </Field>
              <Availability value={f.availability} change={(v) => set("availability", v)} />
              {worksTrade && (
                <>
                  <Field
                    label={
                      isMan
                        ? "Proof of your trade (required)"
                        : "Proof of your trade (for the Trade Verified badge)"
                    }
                    hint="A license, union card, certification, work badge or recent pay stub. Only our membership team sees it."
                  >
                    <div className="flex flex-wrap gap-2">
                      <select
                        className={inputCls + " w-36!"}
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
                        className={`flex min-h-12 min-w-28 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-3 text-sm font-bold transition ${f.proof_path ? "border-blue bg-ice text-blue" : "border-line bg-white text-navy hover:border-blue"}`}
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
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) void uploadProof(file);
                          }}
                          disabled={uploading}
                        />
                      </label>
                    </div>
                  </Field>
                  <details>
                    <summary className="mb-3 cursor-pointer text-sm font-bold text-blue">Trade experience &amp; union membership (optional)</summary>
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
                  </details>
                </>
              )}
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
        <div className="mt-auto pt-6">
          <Button className={s.primary} onClick={nextStep} disabled={pending || uploading}>
            {pending ? "Submitting…" : step === STEPS.length - 1 ? "Submit my application" : "Continue"}
            {!pending && <ArrowRightIcon size={19} weight="bold" />}
          </Button>
        </div>
      </div>
    </main>
  );

  return <AccessFrame signOut busy={pending || uploading}>{application}</AccessFrame>;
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
            className={`min-h-11 rounded-full px-4 py-2.5 text-sm font-bold transition active:scale-95 ${on ? "bg-blue-gradient text-white shadow-soft" : "bg-white text-navy ring-1 ring-line hover:bg-ice hover:ring-blue"}`}
          >
            {o.l}
          </button>
        );
      })}
    </div>
  );
}
