"use client";

import Link from "next/link";
import { HeartArt } from "@/components/MemberTitle";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { nowMs } from "@/lib/plans";
import { primary, quiet } from "../plans/Schedule";
import {
  CalendarDotsIcon,
  ArrowsClockwiseIcon,
  CaretLeftIcon,
  InfoIcon,
  ChatTeardropTextIcon,
  CopyIcon,
  HeartHalfIcon,
  ImageIcon,
  LockSimpleIcon,
  NotePencilIcon,
  ShieldCheckIcon,
  SparkleIcon,
  TranslateIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import { Photo, btn, inputCls } from "@/components/ui";
import { scamSignal } from "@/lib/scam";
import { requestSuggestion } from "./actions";
import { PhotoCheck } from "./PhotoCheck";
import {
  bio,
  dates,
  guidance,
  icebreakers,
  insight,
  languages,
  phrases,
  sensitiveText,
  topics,
  type Topic,
} from "./tools";

const icons = {
  bio: NotePencilIcon,
  icebreaker: ChatTeardropTextIcon,
  date: CalendarDotsIcon,
  coach: HeartHalfIcon,
  insight: UsersIcon,
  translate: TranslateIcon,
  photo: ImageIcon,
  safety: ShieldCheckIcon,
};
const samples: Partial<Record<Topic, string>> = {
  bio: "I repair bikes, bake sourdough and love a Sunday hike.",
  icebreaker: "We both like old movies and street food.",
  date: "A public first date on a rainy Saturday for under $30.",
  coach: "How can I politely ask to reschedule after a shift change?",
  insight: "I like exploring outdoors and they enjoy photography.",
  translate: "Translate into Spanish — Would you like to take a walk on Saturday?",
};

function Suggestion({ children, title = "A starting point" }: { children: string; title?: string }) {
  const [copied, setCopied] = useState("");
  if (!children) return null;
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-mist p-5">
      <h3 className="text-sm font-bold text-blue">{title}</h3>
      <p className="whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]">{children}</p>
      <button
        type="button"
        className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-bold text-blue shadow-soft"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(children);
            setCopied("Copied");
          } catch {
            setCopied("Select the text above to copy it.");
          }
        }}
      >
        <CopyIcon size={16} />
        <span role="status">{copied || "Copy text"}</span>
      </button>
    </div>
  );
}

function Choice({
  label,
  items,
  index,
  change,
}: {
  label: string;
  items: string[];
  index: number;
  change: (n: number) => void;
}) {
  return (
    <label className="block text-sm font-bold">
      {label}
      <select
        className={inputCls + " mt-2 font-medium"}
        value={index}
        onChange={(e) => change(Number(e.target.value))}
      >
        {items.map((text, i) => (
          <option key={text} value={i}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function LocalTools({ topic }: { topic: Exclude<Topic, "icebreaker"> }) {
  const [first, a] = useState(""),
    [second, b] = useState(""),
    [third, c] = useState("");
  const [index, choose] = useState(0),
    [position, select] = useState(0);
  function field(label: string, placeholder: string, value: string, change: (s: string) => void) {
    return (
      <label className="block text-sm font-bold">
        {label}
        <input
          className={inputCls + " mt-2 font-normal"}
          maxLength={120}
          placeholder={placeholder}
          value={value}
          onChange={(e) => change(e.target.value)}
        />
      </label>
    );
  }
  if (topic === "photo") return <PhotoCheck />;
  if (topic === "safety")
    return (
      <>
        <label className="block text-sm font-bold">
          Message to check
          <textarea
            className={inputCls + " mt-2 h-28 font-medium"}
            placeholder="Paste a message here to check it on this device."
            maxLength={2000}
            value={first}
            onChange={(e) => a(e.target.value)}
          />
        </label>
        {first.trim() && (
          <p role="status" className="rounded-xl bg-mist p-4">
            {scamSignal(first)
              ? "This message mentions money, verification codes or moving off the app. Pause and double-check before responding."
              : "No common warning phrases matched. That doesn’t guarantee a message is safe."}
          </p>
        )}
        <p className="text-sm leading-relaxed text-steel">
          This is a local keyword check. Never share sign-in codes or send money. To report someone, open their
          conversation and choose Report under conversation details.
        </p>
        <Link href="/safety" className="font-bold text-blue">
          Visit the safety center
        </Link>
      </>
    );
  let result = "";
  let controls;
  let note = "";
  if (topic === "bio") {
    controls = (
      <>
        {field("After work, you’ll find me…", "trying out a new recipe", first, a)}
        {field("My idea of a great day off is…", "kayaking before brunch", second, b)}
        {field("I’d love to meet someone who…", "will teach me their favorite card game", third, c)}
      </>
    );
    result = bio(first, second, third);
    note =
      "Edit any line until it sounds like you. Copy the draft and paste it into your profile when you’re ready.";
  } else if (topic === "translate") {
    controls = (
      <>
        <Choice label="Phrase" items={phrases.map((p) => p[0])} index={index} change={choose} />
        <Choice label="Translate into" items={languages.slice(1)} index={position} change={select} />
      </>
    );
    result = phrases[index][position + 1];
    note = "The phrasebook works offline once this page has loaded.";
  } else if (topic === "date") {
    controls = (
      <div className="grid gap-4 sm:grid-cols-2">
        <Choice label="When are you both free?" items={Object.keys(dates)} index={index} change={choose} />
        <Choice label="Budget" items={["Free activities", "A little to spend"]} index={position} change={select} />
      </div>
    );
    result = Object.values(dates)[index][position];
    note = "Check local hours, prices and accessibility before making plans.";
  } else if (topic === "coach") {
    controls = <Choice label="I want to…" items={Object.keys(guidance)} index={index} change={choose} />;
    [note, result] = Object.values(guidance)[index];
  } else {
    controls = (
      <>
        {field("Your interests, separated by commas", "reading, hiking, brunch", first, a)}
        {field("Their interests, separated by commas", "photography, brunch", second, b)}
      </>
    );
    result = insight(first, second);
    note = "This compares exact interests you enter here. It can’t predict chemistry.";
  }
  return (
    <>
      {controls}
      {note && <p className="text-sm leading-relaxed text-steel">{note}</p>}
      <Suggestion
        key={result}
        title={
          topic === "translate" ? languages[position + 1] : topic === "bio" ? "Your draft" : "A starting point"
        }
      >
        {result}
      </Suggestion>
      {topic === "bio" && (
        <Link href="/account/edit" className="inline-block font-bold text-blue">
          Edit profile
        </Link>
      )}
      {topic === "date" && (
        <Link href="/plans" className="inline-block font-bold text-blue">
          Plan a date
        </Link>
      )}
    </>
  );
}

function Assisted({ topic, limit }: { topic: Topic; limit: number }) {
  const [value, setValue] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !accepted) return;
    setError("");
    setResult("");
    setBusy(true);
    try {
      const answer = await requestSuggestion(topic, value, accepted);
      if (answer.text) setResult(answer.text);
      if (answer.error) setError(answer.error);
    } catch {
      setError("Couldn’t get a suggestion. Try the local tools.");
    } finally {
      setBusy(false);
      setAccepted(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-bold">
        Your draft or question
        <textarea
          className={inputCls + " mt-2 h-36 font-medium"}
          value={value}
          disabled={busy}
          required
          maxLength={700}
          placeholder={samples[topic]}
          onChange={(e) => {
            setValue(e.target.value);
            setAccepted(false);
            setResult("");
            setError("");
          }}
        />
      </label>
      <p className="text-sm leading-relaxed text-steel">
        Only enter your own words. Leave out names, addresses, account details and private chats. OpenAI may retain
        content for abuse monitoring.{" "}
        <a
          target="_blank"
          rel="noreferrer"
          className="underline"
          href="https://developers.openai.com/api/docs/guides/your-data"
        >
          Data handling
        </a>
      </p>
      {sensitiveText(value) && (
        <p role="alert" className="text-sm text-red-600">
          Remove contact details, payment information and links first.
        </p>
      )}
      <label className="flex items-start gap-2 text-sm font-semibold">
        <input
          className="mt-0.5 size-4 shrink-0"
          type="checkbox"
          required
          disabled={busy}
          checked={accepted}
          onChange={(e) => setAccepted(e.target.checked)}
        />
        I agree to send this draft and selected task to OpenAI for one suggestion.
      </label>
      <button className={btn.primary} disabled={!accepted || !value.trim() || busy || sensitiveText(value)}>
        <SparkleIcon size={18} />
        {busy ? "Writing…" : "Get AI suggestion"}
      </button>
      <p className="text-xs text-steel">
        Up to {limit} attempts per day (UTC), subject to site limits. Failed requests count. Review suggestions
        before using them. Nothing is posted automatically.
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <Suggestion key={result} title="AI suggestion">
        {result}
      </Suggestion>
    </form>
  );
}

export type Recipient = { mid: string; display_name: string; photo: string | null; slots: string[] };
type Recipients = { matches: Recipient[]; initial: string; me: string };

function FirstMessage({ matches, initial, me }: Recipients) {
  const router = useRouter();
  const [mid, setMid] = useState(matches.some((m) => m.mid === initial) ? initial : matches[0]?.mid);
  const [interest, setInterest] = useState("");
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState("");
  const match = matches.find((m) => m.mid === mid);
  const prompts = icebreakers(interest);
  const draft = prompts[index];
  async function useDraft() {
    try {
      if (match) {
        sessionStorage.setItem("bd:draft:" + me + ":" + match.mid, JSON.stringify({ text: draft, created: nowMs() }));
        router.push("/matches/" + match.mid);
      } else {
        await navigator.clipboard.writeText(draft);
        setStatus("Draft copied.");
      }
    } catch {
      setStatus("Select the draft above to copy it.");
    }
  }
  return (
    <div className="space-y-4">
      {match && (
        <div className="flex items-center gap-3 border-b border-line pb-4">
          <Photo src={match.photo} name={match.display_name} className="size-12 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            {matches.length === 1 ? <p className="truncate font-extrabold">{match.display_name}</p> : (
              <select value={mid} aria-label="Choose a conversation" className="w-full truncate bg-white py-2 font-extrabold"
                onChange={(e) => { setMid(e.target.value); setInterest(""); setStatus(""); setIndex(0); }}>
                {matches.map((m) => <option key={m.mid} value={m.mid}>{m.display_name}</option>)}
              </select>
            )}
            <p className="text-[13px] text-steel">{match.slots[0] ? "Both free · " + match.slots[0] : "Start a conversation"}</p>
          </div>
        </div>
      )}
      <label className="block text-sm font-bold">
        Something you both enjoy
        <input value={interest} onChange={(e) => { setInterest(e.target.value); setStatus(""); }} maxLength={120}
          className={inputCls + " mt-2 font-medium"} placeholder="Live music, hiking, coffee…" />
      </label>
      <p aria-live="polite" className="text-lg leading-relaxed font-medium tracking-tight [overflow-wrap:anywhere]">“{draft}”</p>
      <div className="flex flex-wrap justify-between gap-2">
        <button className={quiet} onClick={() => { setIndex((index + 1) % prompts.length); setStatus(""); }}>
          <ArrowsClockwiseIcon size={17} /> Try another
        </button>
        <button className={primary} onClick={useDraft}>
          {match ? <NotePencilIcon size={17} /> : <CopyIcon size={17} />} {match ? "Use draft" : "Copy draft"}
        </button>
      </div>
      {status && <p role="status" className="text-sm text-steel">{status}</p>}
    </div>
  );
}

const main: Topic[] = ["icebreaker", "date", "bio"];
const more = (Object.keys(topics) as Topic[]).filter((key) => !main.includes(key));
const circle = "grid size-11 place-items-center rounded-full border border-line bg-white text-ink hover:border-blue";

export function Coach({ topic, ai, limit, matches, initial, me }: { topic: Topic; ai: boolean; limit: number } & Recipients) {
  const [assisted, setAssisted] = useState(false);
  const [expanded, setExpanded] = useState(!main.includes(topic));
  const [info, setInfo] = useState(false);
  const content = topics[topic];
  const choices = ai && !!samples[topic];
  const first = topic === "icebreaker";
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="grid grid-cols-[44px_1fr_44px] items-center text-center">
        <Link href={initial ? "/matches/" + initial : "/home"} className={circle} aria-label={initial ? "Back to chat" : "Back to home"}>
          <CaretLeftIcon size={19} weight="bold" />
        </Link>
        <h1 className="text-xl font-extrabold tracking-tight sm:text-3xl">Dating assistant</h1>
        <button className={circle} aria-label="About the assistant" aria-expanded={info} onClick={() => setInfo(!info)}><InfoIcon size={22} /></button>
      </header>
      {info && (
        <div className="space-y-2 rounded-2xl bg-ice p-4 text-sm leading-6">
          <p>Local tools work on this device. They never read your private messages. When you choose Use draft, the text opens in your chat for editing.</p>
          {ai && <p>AI suggestions only use a draft after you agree to share it.</p>}
          <Link className="font-bold text-blue" href="/settings#privacy">Privacy settings</Link>
        </div>
      )}
      <div className="relative isolate overflow-hidden rounded-3xl blue-orbits px-5 py-6 text-white shadow-soft sm:px-8">
        <div aria-hidden className="absolute -top-1 -right-5 -z-10 size-40 rounded-full bg-linear-to-b from-[#027bff35] to-[#071c8899] ring-[27px] ring-[#ffffff0d] outline outline-offset-[52px] outline-[#ffffff40]" />
        <HeartArt className="absolute top-1/2 right-[6%] hidden w-[18%] max-w-32 -translate-y-1/2 -rotate-12 drop-shadow-xl md:block" />
        <SparkleIcon weight="fill" size={18} className="absolute top-5 right-6" />
        <SparkleIcon weight="fill" size={32} />
        <h2 className="mt-3 max-w-60 text-[26px] leading-[1.18] font-extrabold tracking-tight sm:max-w-[68%] sm:text-3xl">
          {first ? "A first message that sounds like you" : content.label}
        </h2>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <section>
          <h2 className="mb-3 font-extrabold tracking-tight">What would you like help with?</h2>
          <nav aria-label="Dating tools" className="flex flex-wrap gap-1.5 lg:grid">
            {[...main, ...more].map((key) => {
              const Icon = icons[key];
              const href = "/assistant?task=" + key + (initial ? "&match=" + initial : "");
              return (
                <Link key={key} aria-current={topic === key ? "page" : undefined} href={href}
                  className={(!expanded && more.includes(key) ? "hidden lg:flex " : "flex ") +
                    "min-h-10 items-center gap-2 rounded-full border border-line px-3 py-2 text-[13px] font-bold transition lg:px-4 lg:py-3 lg:text-sm " +
                    (topic === key ? "bg-blue text-white shadow-soft" : "bg-white hover:border-blue")}>
                  <Icon size={19} weight={topic === key ? "fill" : "regular"} className="hidden shrink-0 lg:block" />
                  {key === "bio" ? "Bio" : topics[key].label}
                </Link>
              );
            })}
            <button className="min-h-10 px-2 text-[13px] font-bold text-blue lg:hidden" aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}>{expanded ? "Less" : "More"}</button>
          </nav>
        </section>
        <section className="min-w-0 space-y-4">
          <div className="space-y-4 rounded-3xl border border-line bg-white p-4 shadow-card sm:p-6">
            {(!first || assisted) && <p className="text-sm leading-relaxed text-steel">{content.description}</p>}
          {choices && (
            <div className="mt-5 flex flex-wrap gap-2 text-sm font-bold">
              {[false, true].map((useAI) => (
                <button
                  key={String(useAI)}
                  aria-pressed={assisted === useAI}
                  className={
                    "rounded-xl px-4 py-2 " + (assisted === useAI ? "bg-blue text-white" : "bg-mist text-steel")
                  }
                  onClick={() => setAssisted(useAI)}
                >
                  {useAI ? "AI suggestion" : "Local tools"}
                </button>
              ))}
            </div>
          )}

            {assisted && choices ? <Assisted topic={topic} limit={limit} /> :
              topic === "icebreaker" ? <FirstMessage matches={matches} initial={initial} me={me} /> : <LocalTools topic={topic} />}
          </div>
          <div className="flex items-start gap-3 rounded-2xl bg-ice p-4 text-sm leading-6">
            <LockSimpleIcon className="shrink-0 text-blue" size={21} weight="duotone" />
            {assisted ? "Share only what you type. Review each suggestion before using it." : "You choose what to send. Drafts are never sent automatically."}
          </div>
          <Link href="/settings#privacy" className="block py-3 text-center text-sm font-bold text-blue hover:underline">Privacy settings</Link>
        </section>
      </div>
    </div>
  );
}
