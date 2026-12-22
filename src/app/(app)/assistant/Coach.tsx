"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CalendarDotsIcon,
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
import { btn, inputCls } from "@/components/ui";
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

function LocalTools({ topic }: { topic: Topic }) {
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
  } else if (topic === "icebreaker") {
    controls = (
      <>
        {field("Something you both enjoy", "live music", first, a)}
        <button onClick={() => choose((index + 1) % 3)} className="text-sm font-bold text-blue">
          Try another opener
        </button>
      </>
    );
    result = icebreakers(first)[index];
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

export function Coach({ topic, ai, limit }: { topic: Topic; ai: boolean; limit: number }) {
  const [assisted, setAssisted] = useState(false);
  const content = topics[topic];
  const choices = ai && !!samples[topic];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight">Dating coach</h1>
        <span className="flex items-center gap-2 text-sm font-semibold text-steel">
          <LockSimpleIcon size={17} />
          {assisted ? "Share only what you type" : "Works on this device"}
        </span>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav
          aria-label="Dating tools"
          className="grid grid-cols-2 gap-1 rounded-3xl border border-line bg-white p-2 sm:grid-cols-3 lg:grid-cols-1 lg:p-3"
        >
          {(Object.keys(topics) as Topic[]).map((key) => {
            const Icon = icons[key];
            return (
              <Link
                key={key}
                aria-current={topic === key ? "page" : undefined}
                href={"/assistant?task=" + key}
                className={
                  "flex items-center gap-2 rounded-2xl px-2 py-3 text-xs font-bold transition sm:gap-3 sm:px-3 sm:text-sm " +
                  (topic === key ? "bg-ice text-blue" : "hover:bg-mist")
                }
              >
                <Icon size={20} weight={topic === key ? "fill" : "regular"} className="shrink-0" />
                {topics[key].label}
              </Link>
            );
          })}
        </nav>
        <section className="min-w-0 rounded-3xl border border-line bg-white p-5 shadow-soft sm:p-8">
          <h2 className="text-2xl font-extrabold tracking-tight">{content.label}</h2>
          <p className="mt-2 text-sm leading-relaxed text-steel">{content.description}</p>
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
          <div className="mt-6 space-y-5">
            {assisted && choices ? <Assisted topic={topic} limit={limit} /> : <LocalTools topic={topic} />}
          </div>
        </section>
      </div>
    </div>
  );
}
