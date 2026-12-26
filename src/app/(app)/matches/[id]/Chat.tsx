"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowBendUpLeftIcon,
  ArrowLeftIcon,
  ArchiveIcon,
  CalendarPlusIcon,
  CheckIcon,
  ChecksIcon,
  DotsThreeIcon,
  GiftIcon,
  HeartIcon,
  MagnifyingGlassIcon,
  MicrophoneIcon,
  ArrowRightIcon,
  PaperPlaneRightIcon,
  PlusIcon,
  PushPinIcon,
  SealCheckIcon,
  SmileyIcon,
  StarIcon,
  ThumbsUpIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Photo } from "@/components/ui";
import { ChatLocked } from "@/components/ChatLocked";
import type { ChatAccess } from "@/lib/chat-access";
import { createClient } from "@/lib/supabase/client";
import { GIFTS, GOALS, SCHEDULES, nowMs } from "@/lib/plans";
import { scamSignal } from "@/lib/scam";
import { blockAction, reportAction, sendGiftAction } from "../../actions";
import { Attachment, Media } from "./Media";
import { Calls } from "./Calls";
import { messagePreview, type Conversation, type Msg, type Presence, type Reaction } from "../types";

const reactions = { heart: HeartIcon, laugh: SmileyIcon, like: ThumbsUpIcon, star: StarIcon };
const icon =
  "inline-grid size-9 shrink-0 place-items-center rounded-full text-steel transition hover:bg-ice hover:text-blue focus-visible:ring-2 focus-visible:ring-blue disabled:opacity-40 max-lg:size-11";
const messageFields = "id,match_id,sender,body,gift,created_at,reply_to,media_type";
const panel = "max-h-[36dvh] overflow-y-auto border-b border-line px-4 py-3";
type Props = {
  thread: Conversation;
  meId: string;
  initial: Msg[];
  slots: string[];
  presence: Presence[];
  reactions: Reaction[];
  callsEnabled: boolean;
  access: ChatAccess;
};

function updateReaction(previous: Reaction[], next: Reaction) {
  return [...previous.filter((r) => r.member !== next.member || r.message_id !== next.message_id), next];
}
function merge(previous: Msg[], rows: Msg[]) {
  const byId = new Map(previous.map((m) => [m.id, m]));
  for (const m of rows) byId.set(m.id, m);
  return [...byId.values()].sort((a, b) => a.id - b.id);
}
function defaultPresence(member: string): Presence {
  return { member, read_at: null, accept_media: false, typing_until: null };
}

export function Chat({
  thread,
  meId,
  initial,
  slots,
  presence,
  reactions: initialReactions,
  callsEnabled,
  access,
}: Props) {
  const { match_id: id, other } = thread;
  const { self_paid, partner_paid } = access;
  const locked = !self_paid || !partner_paid;
  const router = useRouter();
  const [messages, setMessages] = useState(initial);
  const [more, setMore] = useState(initial.length === 80);
  const [mine, setMine] = useState(presence.find((p) => p.member === meId) ?? defaultPresence(meId));
  const [theirs, setTheirs] = useState(presence.find((p) => p.member === other.id) ?? defaultPresence(other.id));
  const [typing, setTyping] = useState(false);
  const [likes, setLikes] = useState(initialReactions);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Msg[] | null>(null);
  const [tool, setTool] = useState<
    "settings" | "search" | "emoji" | "media" | "gifts" | "report" | "unmatch" | "block" | null
  >(null);
  const [selected, select] = useState<number | null>(null);
  const [reply, setReply] = useState<Msg | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const lastTyped = useRef(0);
  const latest = messages.at(-1);
  const [offline, setOffline] = useState(false);
  const receiptEnabled = Boolean(mine.read_at);
  const planHref = "/plans?match=" + id + "#new-plan";
  const db = createClient();
  const match = { match_id: id, member: meId };
  const warning = messages.some((m) => m.sender !== meId && scamSignal(m.body));

  useEffect(() => {
    if (locked) return;
    // Consume a one-time handoff from the assistant, never send it automatically.
    const task = window.setTimeout(() => {
      const key = "bd:draft:" + meId + ":" + id;
      try {
        const value = sessionStorage.getItem(key);
        if (!value) return;
        sessionStorage.removeItem(key);
        const draft = JSON.parse(value);
        if (typeof draft.text === "string" && draft.text.length < 500 && draft.created > nowMs() - 300000) {
          setText((current) => current || draft.text);
        }
      } catch {
        // Storage is optional. A blocked or invalid handoff must not interrupt chat.
      }
    }, 0);
    return () => window.clearTimeout(task);
  }, [meId, id, locked]);

  useEffect(() => {
    const client = createClient();
    const filter = { schema: "public", filter: "match_id=eq." + id };
    const channel = client
      .channel("chat-" + id)
      .on("postgres_changes", { event: "INSERT", table: "messages", ...filter }, ({ new: row }) =>
        setMessages((prev) => merge(prev, [row as Msg])),
      )
      .on("postgres_changes", { event: "*", table: "blue_date_chat_reactions", ...filter }, ({ new: row }) => {
        if ("member" in row) setLikes((prev) => updateReaction(prev, row as Reaction));
      })
      .on("postgres_changes", { event: "*", table: "blue_date_chat_presence", ...filter }, ({ new: row }) => {
        if ("member" in row && row.member !== meId) setTheirs(row as Presence);
      })
      .subscribe((status) => {
        setOffline(status !== "SUBSCRIBED");
        if (status !== "SUBSCRIBED") return;
        void client
          .from("messages")
          .select(messageFields)
          .eq("match_id", id)
          .order("id", { ascending: false })
          .limit(80)
          .then(({ data }) => {
            if (data) setMessages((prev) => merge(prev, data));
          });
      });
    async function catchUp() {
      if (document.hidden) return;
      const { data, error } = await client
        .rpc("blue_date_chat_access")
        .eq("mid", id)
        .maybeSingle<ChatAccess>();
      if (!error && !data) {
        router.replace("/matches");
        return;
      }
      if (!data || document.hidden) return;
      // Open or lock the composer when either membership changes.
      if (data.self_paid !== self_paid || data.partner_paid !== partner_paid) router.refresh();
      const { data: missed } = await client
        .from("messages")
        .select(messageFields)
        .eq("match_id", id)
        .order("id", { ascending: false })
        .limit(80);
      if (missed?.length) setMessages((prev) => (prev.at(-1)?.id === missed[0].id ? prev : merge(prev, missed)));
    }
    const check = setInterval(catchUp, 30000);
    document.addEventListener("visibilitychange", catchUp);
    return () => {
      document.removeEventListener("visibilitychange", catchUp);
      clearInterval(check);
      void client.removeChannel(channel);
    };
  }, [id, meId, router, self_paid, partner_paid]);

  useEffect(() => {
    const until = theirs.typing_until;
    const delay = until ? Math.min(5000, Date.parse(until) - Date.now()) : 0;
    const start = setTimeout(() => setTyping(delay > 0), 0);
    const stop = setTimeout(() => setTyping(false), Math.max(0, delay));
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [theirs.typing_until]);

  useEffect(() => {
    if (results) return;
    const box = scroller.current;
    if (box) box.scrollTop = box.scrollHeight;
    if (!latest) return;
    const seen = () => {
      if (document.hidden) return;
      const client = createClient();
      const key = { member: meId, match_id: id };
      void client
        .from("blue_date_chat_settings")
        .upsert({ ...key, seen_at: latest.created_at })
        .then(() => {});
      if (receiptEnabled)
        void client
          .from("blue_date_chat_presence")
          .upsert({ ...key, read_at: latest.created_at })
          .then(() => {});
    };
    seen();
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [latest, id, meId, receiptEnabled, results]);

  // Keep the newest message in view when the keyboard opens, unless the
  // reader has scrolled up to an older message.
  useEffect(() => {
    const box = scroller.current;
    if (!box || results) return;
    let height = box.clientHeight;
    const observer = new ResizeObserver(() => {
      if (box.scrollHeight - height - box.scrollTop <= 8) box.scrollTop = box.scrollHeight;
      height = box.clientHeight;
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [results]);

  function close() {
    setTool(null);
    setResults(null);
    setSearch("");
    setError("");
  }
  function sent(m: Msg) {
    setMessages((prev) => merge(prev, [m]));
    close();
  }
  async function send(gift?: keyof typeof GIFTS) {
    if (pending || (!gift && !text.trim())) return;
    setPending(true);
    setError("");
    try {
      if (gift) {
        const answer = await sendGiftAction(id, gift, text.trim());
        if (!answer.ok) return setError(answer.error);
        router.refresh();
      } else {
        const { data, error } = await db
          .from("messages")
          .insert({ match_id: id, sender: meId, body: text.trim(), reply_to: reply?.id ?? null })
          .select(messageFields)
          .single();
        if (error) {
          router.refresh();
          return setError("Couldn’t send the message. Check your connection and match status.");
        }
        sent(data);
      }
      setText("");
      setReply(null);
      close();
      void db
        .from("blue_date_chat_presence")
        .upsert({ ...match, typing_until: null })
        .then(() => {});
      lastTyped.current = 0;
    } catch {
      setError("Couldn’t send the message. Try again.");
    } finally {
      setPending(false);
    }
  }
  function type(value: string) {
    setText(value);
    const now = nowMs();
    if (now - lastTyped.current < 2500) return;
    lastTyped.current = now;
    void db
      .from("blue_date_chat_presence")
      .upsert({ ...match, typing_until: new Date(now + 4300).toISOString() })
      .then(() => {});
  }
  async function react(message_id: number, reaction: Reaction["reaction"]) {
    const active = likes.some((r) => r.member === meId && r.message_id === message_id && r.reaction === reaction);
    const next = { ...match, message_id, reaction: active ? null : reaction };
    const { error } = await db.from("blue_date_chat_reactions").upsert(next);
    if (error) return setError("Couldn’t save that reaction.");
    setLikes((prev) => updateReaction(prev, next));
    select(null);
  }
  async function toggle(field: "pinned" | "archived" | "read_at" | "accept_media") {
    if (field === "pinned" || field === "archived") {
      const { error } = await db.from("blue_date_chat_settings").upsert({ ...match, [field]: !thread[field] });
      if (error) return setError("Couldn’t update the conversation.");
      close();
      router.refresh();
    } else {
      const change =
        field === "accept_media"
          ? { accept_media: !mine.accept_media }
          : { read_at: mine.read_at ? null : (latest?.created_at ?? thread.matched_at) };
      const { error } = await db.from("blue_date_chat_presence").upsert({ ...match, ...change });
      if (error) return setError("Couldn’t update your preferences.");
      setMine({ ...mine, ...change });
    }
  }
  async function leave(form: FormData) {
    setPending(true);
    try {
      if (tool === "unmatch") {
        const res = await db.rpc("blue_date_unmatch", { mid: id });
        if (res.error) return setError("Unable to unmatch. Please try again.");
      } else {
        const res =
          tool === "report"
            ? await reportAction(other.id, String(form.get("reason")), String(form.get("details")))
            : await blockAction(other.id);
        if (!res.ok) return setError(res.error);
      }
      router.replace("/matches");
      router.refresh();
    } finally {
      setPending(false);
    }
  }
  async function load(find: boolean) {
    let query = db
      .from("messages")
      .select(messageFields)
      .eq("match_id", id)
      .order("id", { ascending: false })
      .limit(80);
    if (find) query = query.ilike("body", "%" + search.trim().replace(/[%_]/g, "\\$&") + "%");
    else query = query.lt("id", messages[0]?.id);
    const { data, error } = await query;
    if (error) return setError("Couldn’t load messages.");
    if (find) setResults(data.reverse());
    else {
      setMore(data.length === 80);
      setMessages((prev) => merge(prev, data));
    }
  }
  function toggleMedia() {
    close();
    if (tool !== "media") setTool("media");
  }
  const matchInfo = (
    <>
      {slots.length > 0 && (
        <p className="text-sm leading-relaxed text-steel">
          <strong className="block text-ink">Both free</strong>
          {slots.join(" · ")}
        </p>
      )}
      {!locked && (
        <Link
          className="flex items-center justify-center gap-2 rounded-xl bg-ice px-3 py-3 text-sm font-bold text-blue"
          href={planHref}
        >
          <CalendarPlusIcon size={19} /> Plan a date
        </Link>
      )}
    </>
  );

  return (
    <>
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-1 border-b border-line px-2 py-3 max-lg:gap-0 max-lg:py-2 lg:@2xl:px-4">
          <Link href="/matches" aria-label="Back to conversations" className={icon + " lg:@2xl:hidden"}>
            <ArrowLeftIcon size={20} />
          </Link>
          <Link href={"/profile/" + other.id} className="flex min-w-0 flex-1 items-center gap-2">
            <Photo
              src={other.photos[0]}
              name={other.display_name}
              className={"size-10 shrink-0 rounded-full" + (callsEnabled ? " @max-[370px]:hidden" : "")}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="truncate font-extrabold">{other.display_name}</p>
                {other.id_verified && <SealCheckIcon size={18} weight="fill" className="shrink-0 text-blue" aria-label="Verified" />}
              </div>
              <p className="truncate text-xs text-steel" aria-live="polite" suppressHydrationWarning>
                {typing ? "Typing…" : "Connected " + new Date(thread.matched_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </p>
            </div>
          </Link>
          {callsEnabled && !locked && <Calls id={id} me={meId} name={other.display_name} />}
          <button
            aria-label="Search messages"
            className={icon}
            onClick={() => {
              close();
              if (tool !== "search") setTool("search");
            }}
          >
            <MagnifyingGlassIcon size={20} />
          </button>
          <button
            aria-label="Conversation details"
            className={icon}
            onClick={() => {
              close();
              if (tool !== "settings") setTool("settings");
            }}
          >
            <DotsThreeIcon size={26} weight="bold" />
          </button>
        </div>
        {tool === "settings" && (
          <div className={panel + " space-y-3 text-sm"}>
            <div className="grid gap-2 @5xl:hidden">{matchInfo}</div>
            <div className="flex flex-wrap gap-3 font-bold text-blue">
              <button className="flex items-center gap-1" onClick={() => toggle("pinned")}>
                <PushPinIcon />
                {thread.pinned ? "Unpin" : "Pin"}
              </button>
              <button className="flex items-center gap-1" onClick={() => toggle("archived")}>
                <ArchiveIcon />
                {thread.archived ? "Restore" : "Archive"}
              </button>
              <Link href={"/assistant?task=translate&match=" + id}>Translate</Link>
            </div>
            <label className="flex gap-2">
              <input type="checkbox" checked={receiptEnabled} onChange={() => toggle("read_at")} /> Share read
              receipts in this chat
            </label>
            <label className="flex gap-2">
              <input type="checkbox" checked={mine.accept_media} onChange={() => toggle("accept_media")} /> Allow
              incoming photos, GIFs and voice notes
            </label>
            <div className="flex flex-wrap gap-4 font-bold text-red-600">
              <button onClick={() => setTool("unmatch")}>Unmatch</button>
              <button onClick={() => setTool("block")}>Block</button>
              <button onClick={() => setTool("report")}>Report</button>
            </div>
          </div>
        )}
        {(tool === "block" || tool === "unmatch" || tool === "report") && (
          <form className={panel + " grid gap-3 text-sm"} action={leave}>
            <p className="font-bold">
              {tool === "unmatch"
                ? "Permanently close this chat for both of you?"
                : tool === "block"
                  ? "Stop this member contacting you?"
                  : "Report and block this member?"}
            </p>
            {tool === "report" && (
              <>
                <label>
                  Reason
                  <select name="reason" className="block w-full rounded-xl border border-line bg-white p-2">
                    {["scam", "fake", "harassment", "inappropriate", "underage", "other"].map((reason) => (
                      <option key={reason}>{reason}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Details
                  <textarea
                    name="details"
                    className="block w-full rounded-xl border border-line p-2"
                    maxLength={1000}
                  />
                </label>
              </>
            )}
            <div className="flex gap-4 font-bold">
              <button type="button" onClick={close}>
                Cancel
              </button>
              <button className="text-red-600" disabled={pending}>
                Confirm {tool}
              </button>
            </div>
          </form>
        )}
        {tool === "search" && (
          <form
            className={panel + " flex items-center gap-2 text-sm"}
            onSubmit={(e) => {
              e.preventDefault();
              void load(true);
            }}
          >
            <input
              autoFocus
              type="search"
              className="min-w-0 flex-1 bg-transparent"
              placeholder="Search this conversation"
              aria-label="Search this conversation"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              required
            />
            <button className="font-bold text-blue">Find</button>
            <button type="button" onClick={close} aria-label="Clear search">
              <XIcon size={18} />
            </button>
          </form>
        )}
        {!locked && !!slots.length && !tool && (
          <Link href={planHref}
            className="mx-4 mt-3 flex items-start gap-2.5 rounded-2xl bg-ice p-3 text-sm text-blue @5xl:hidden [@media(max-height:600px)]:hidden">
            <CalendarPlusIcon size={21} weight="duotone" className="mt-0.5 shrink-0" />
            <div>
              <strong className="block text-ink">You’re both free on {slots[0].toLowerCase()}.</strong>
              <span className="mt-0.5 flex items-center gap-1 text-xs font-bold">Find a time <ArrowRightIcon weight="bold" /></span>
            </div>
          </Link>
        )}
        {offline && (
          <p role="status" className="bg-amber/15 px-4 py-2 text-xs font-semibold">
            Reconnecting to live chat. Messages may be delayed.
          </p>
        )}
        {warning && (
          <Link href="/safety" className="bg-amber/15 px-4 py-2 text-xs font-semibold">
            Never send money or gift cards to a match. Read safety tips.
          </Link>
        )}
        <div
          ref={scroller}
          role="log"
          className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain bg-linear-to-b from-mist to-ice/75 px-4 py-3 @2xl:px-5"
        >
          {results ? (
            <p className="text-center text-xs text-steel">
              {results.length === 80 ? "Latest 80 results" : results.length + " results"}
            </p>
          ) : (
            more && (
              <button className="mx-auto block text-xs font-semibold text-blue" onClick={() => load(false)}>
                Earlier messages
              </button>
            )
          )}
          {!messages.length && (
            <div className="mx-auto max-w-xs space-y-3 py-6 text-center">
              <Photo src={other.photos[0]} name={other.display_name} className="mx-auto size-20 rounded-full" />
              <p className="text-lg font-extrabold">
                {locked ? "You’re connected with " + other.display_name : "Say hi to " + other.display_name}
              </p>
              {!locked && <p className="text-sm text-steel">Try a conversation starter</p>}
              {!locked && [
                slots.length
                  ? "Would you like to meet for coffee? We’re both free on " + slots[0].toLowerCase() + "."
                  : "What’s your favorite way to spend a day off?",
                "What made you smile this week?",
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => {
                    setText(prompt);
                    input.current?.focus();
                  }}
                  className="rounded-2xl border border-line bg-white px-4 py-2 text-sm text-blue"
                >
                  {prompt}
                </button>
              ))}
              {!locked && (
                <Link className="block text-sm font-bold text-blue" href={"/assistant?task=icebreaker&match=" + id}>
                  More ideas
                </Link>
              )}
            </div>
          )}
          {(results ?? messages).map((m, i, list) => {
            const mine = m.sender === meId;
            const quote = m.reply_to && messages.find((q) => q.id === m.reply_to);
            const date = new Date(m.created_at);
            const read = theirs.read_at && Date.parse(theirs.read_at) >= date.getTime();
            const badges = likes.filter((r) => r.message_id === m.id && r.reaction);
            const gift = m.gift && Object.hasOwn(GIFTS, m.gift) ? GIFTS[m.gift as keyof typeof GIFTS] : null;
            return (
              <div key={m.id}>
                {(!i || date.toDateString() !== new Date(list[i - 1].created_at).toDateString()) && (
                  <p suppressHydrationWarning className="my-4 text-center text-xs text-steel">
                    {date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                  </p>
                )}
                <div className={`flex items-end gap-1 ${mine ? "flex-row-reverse" : ""}`}>
                  <div
                    className={`min-w-0 max-w-[80%] rounded-[22px] px-4 py-2.5 text-[15px] leading-snug ${mine ? "rounded-br-sm bg-blue-gradient text-white shadow-[0_4px_12px_-6px_#144ccc5c]" : "rounded-bl-sm bg-white text-ink shadow-[0_3px_12px_-6px_#0d408a38]"}`}
                  >
                    {m.reply_to && (
                      <p className="mb-1 truncate border-l-2 pl-2 text-xs opacity-80">
                        {quote ? messagePreview(quote) : "Earlier message"}
                      </p>
                    )}
                    {gift && (
                      <p className="font-semibold">
                        {gift.emoji} {gift.label}
                      </p>
                    )}
                    {m.media_type ? (
                      <Attachment message={m} mine={mine} />
                    ) : (
                      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</p>
                    )}
                    {m.body.includes("Open Date plans") && (
                      <Link className="font-bold underline" href="/plans">
                        View date plans
                      </Link>
                    )}
                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-[11px] ${mine ? "opacity-90" : "text-steel"}`}
                    >
                      {badges.map((b) => {
                        const Icon = reactions[b.reaction!];
                        return <Icon key={b.member} aria-label={b.reaction!} size={15} weight="fill" />;
                      })}
                      <time suppressHydrationWarning dateTime={m.created_at}>
                        {date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </time>
                      {mine && (read ? <ChecksIcon aria-label="Read" /> : <CheckIcon aria-label="Sent" />)}
                    </div>
                  </div>
                  {!locked && (
                    <button
                      aria-label="Reply or react"
                      className={icon}
                      onClick={() => select(selected === m.id ? null : m.id)}
                    >
                      <DotsThreeIcon size={20} weight="bold" />
                    </button>
                  )}
                </div>
                {!locked && selected === m.id && (
                  <div className="mt-1 flex justify-center gap-1 rounded-full bg-white p-1 shadow-soft">
                    <button
                      aria-label="Reply"
                      className={icon}
                      onClick={() => {
                        setReply(m);
                        close();
                        select(null);
                        input.current?.focus();
                      }}
                    >
                      <ArrowBendUpLeftIcon size={20} />
                    </button>
                    {(Object.keys(reactions) as (keyof typeof reactions)[]).map((k) => {
                      const Icon = reactions[k];
                      return (
                        <button key={k} aria-label={k} className={icon} onClick={() => react(m.id, k)}>
                          <Icon
                            size={20}
                            weight={badges.some((b) => b.member === meId && b.reaction === k) ? "fill" : "regular"}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="overflow-y-auto overscroll-contain p-3 max-lg:max-h-[55dvh] max-lg:px-3">
          {error && (
            <p role="alert" className="mb-2 text-sm text-red-600">
              {error}
            </p>
          )}
          {locked ? (
            <ChatLocked name={other.display_name} access={access} />
          ) : (
          <>
          {reply && (
            <div className="mb-2 flex items-center gap-2 text-xs">
              <ArrowBendUpLeftIcon />
              <p className="min-w-0 flex-1 truncate">{messagePreview(reply)}</p>
              <button aria-label="Cancel reply" onClick={() => setReply(null)}>
                <XIcon />
              </button>
            </div>
          )}
          {scamSignal(text) && (
            <p className="mb-2 text-xs">Keep financial and contact details private until you feel safe.</p>
          )}
          {tool === "emoji" && (
            <div className="mb-2 flex flex-wrap gap-1">
              {["❤️", "😊", "😂", "😍", "🙌", "👋", "☕", "👍"].map((emoji) => (
                <button key={emoji} type="button" className="size-11 rounded-full bg-ice text-xl"
                  disabled={pending || text.length + emoji.length > 2000}
                  onClick={() => {
                    type(text + emoji);
                    close();
                    input.current?.focus();
                  }}>{emoji}</button>
              ))}
            </div>
          )}
          {(!tool || tool === "gifts") && (
            <div className="mb-3 flex flex-wrap gap-2">
              <Link href={planHref} className="flex min-h-10 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-bold hover:bg-ice">
                <CalendarPlusIcon size={17} /> Suggest a date
              </Link>
              <button type="button" className="flex min-h-10 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-bold hover:bg-ice"
                aria-expanded={tool === "gifts"}
                onClick={() => {
                  close();
                  if (tool !== "gifts") setTool("gifts");
                }}>
                <GiftIcon size={17} /> Send a gift
              </button>
            </div>
          )}
          {tool === "gifts" && (
            <div className="mb-2 flex flex-wrap gap-2 text-xs">
              {Object.entries(GIFTS).map(([kind, g]) => (
                <button
                  className="rounded-xl bg-ice p-2 font-bold text-blue"
                  key={kind}
                  disabled={pending}
                  onClick={() => send(kind as keyof typeof GIFTS)}
                >
                  {g.emoji} {g.label} · {g.cost} {g.cost === 1 ? "coin" : "coins"}
                </button>
              ))}
            </div>
          )}
          {tool === "media" && (
            <div className="mb-2 text-xs">
              <Link href={planHref} className="font-bold text-blue">
                Invite on a date
              </Link>
              {theirs.accept_media ? (
                <Media id={id} sent={sent} error={setError} />
              ) : (
                <p className="mt-2 text-steel">
                  Attachments need permission. Your match can enable them in conversation details.
                </p>
              )}
            </div>
          )}
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <button type="button" aria-label="Attachments and invitations"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-ice text-blue"
              aria-expanded={tool === "media"} onClick={toggleMedia}>
              {tool === "media" ? <XIcon size={20} /> : <PlusIcon size={20} weight="bold" />}
            </button>
            <div className="flex min-h-12 min-w-0 flex-1 items-center rounded-[26px] border border-line bg-mist pl-4 focus-within:ring-2 focus-within:ring-blue">
              <input ref={input} readOnly={pending} enterKeyHint="send" autoComplete="off"
                className="min-w-0 flex-1 bg-transparent text-base outline-none" aria-label="Message"
                maxLength={2000} placeholder="Message" value={text} onChange={(e) => type(e.target.value)} />
              <button type="button" aria-label="Choose emoji" className={icon} aria-expanded={tool === "emoji"}
                onClick={() => {
                  close();
                  if (tool !== "emoji") setTool("emoji");
                }}>
                <SmileyIcon size={22} />
              </button>
            </div>
            {text.trim() ? (
              <button aria-label="Send" disabled={pending} onMouseDown={(e) => e.preventDefault()}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-gradient text-white shadow-soft disabled:opacity-40">
                <PaperPlaneRightIcon weight="fill" size={20} />
              </button>
            ) : (
              <button aria-label="Voice note options" type="button" disabled={pending} onClick={toggleMedia}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-gradient text-white shadow-soft disabled:opacity-40">
                <MicrophoneIcon weight="fill" size={22} />
              </button>
            )}
          </form>
          </>
          )}
        </div>
      </div>
      <aside className="hidden w-60 shrink-0 space-y-5 overflow-y-auto border-l border-line p-5 @5xl:block">
        <Link href={"/profile/" + other.id} className="block">
          <Photo name={other.display_name} src={other.photos[0]} className="aspect-square w-full rounded-2xl" />
          <h2 className="mt-3 text-lg font-extrabold">
            {other.display_name}, {other.age}{" "}
            {other.id_verified && (
              <SealCheckIcon aria-label="ID verified" size={19} className="inline text-blue" weight="fill" />
            )}
          </h2>
          <p className="text-sm text-steel">
            {other.city}, {other.state}
          </p>
        </Link>
        {other.bio && <p className="line-clamp-4 text-sm">{other.bio}</p>}
        <p className="text-sm leading-relaxed text-steel">
          {[
            other.trade,
            other.schedule && SCHEDULES[other.schedule],
            other.relationship_goal && GOALS[other.relationship_goal],
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {matchInfo}
        <Link href="/safety" className="block text-center text-xs font-bold text-steel">
          Dating safety tips
        </Link>
      </aside>
    </>
  );
}
