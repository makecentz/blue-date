"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { GIFTS } from "@/lib/plans";
import { scamSignal } from "@/lib/scam";
import type { PublicProfile } from "@/lib/session";
import { ChevronLeft, CoinIcon, Photo, SendIcon, ShieldIcon, btn } from "@/components/ui";
import { buyTimedAction, sendGiftAction, sendMessageAction } from "../../actions";

export type Msg = { id: number; sender: string; body: string; gift: string | null; created_at: string };

export function Chat({ matchId, meId, other, initial, canMessage, coins }: {
  matchId: string; meId: string; other: PublicProfile; initial: Msg[]; canMessage: boolean; coins: number;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [locked, setLocked] = useState(!canMessage);
  const [error, setError] = useState<string | null>(null);
  const [gifts, setGifts] = useState(false);
  const [pending, start] = useTransition();
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`match-${matchId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `match_id=eq.${matchId}` }, (payload) => {
        const m = payload.new as Msg;
        setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const typingWarning = scamSignal(text);
  const incomingWarning = messages.some((m) => m.sender !== meId && scamSignal(m.body));

  function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setError(null);
    start(async () => {
      const res = await sendMessageAction(matchId, body);
      if (!res.ok) {
        if (res.error === "LOCKED") setLocked(true);
        else setError(res.error);
        return;
      }
      setText("");
      router.refresh();
    });
  }

  function gift(kind: keyof typeof GIFTS) {
    setGifts(false);
    start(async () => {
      const res = await sendGiftAction(matchId, kind, text.trim());
      if (!res.ok) return setError(res.error);
      setText("");
      router.refresh();
    });
  }

  function chatPass() {
    start(async () => {
      const res = await buyTimedAction("chat_pass_24h");
      if (!res.ok) return setError(res.error);
      setLocked(false);
      router.refresh();
    });
  }

  return (
    <div className="-mx-5 -mt-3 flex min-h-[calc(100dvh-9rem)] flex-col">
      <div className="sticky top-[60px] z-20 flex items-center gap-3 border-b border-line bg-white/95 px-4 py-3 backdrop-blur">
        <Link href="/matches" aria-label="Back" className="grid size-9 place-items-center rounded-full bg-mist"><ChevronLeft className="size-5" /></Link>
        <Link href={`/profile/${other.id}`} className="flex items-center gap-3">
          <Photo src={other.photos[0]} name={other.display_name} className="size-11 rounded-full" />
          <div>
            <p className="font-extrabold leading-tight">{other.display_name}</p>
            <p className="text-xs text-steel">{other.trade ?? `${other.city}, ${other.state}`}</p>
          </div>
        </Link>
      </div>

      {incomingWarning && (
        <div className="mx-4 mt-3 flex gap-2 rounded-2xl bg-amber/15 p-3 text-xs font-semibold text-ink">
          <ShieldIcon className="size-5 shrink-0 text-amber" />
          Never send money, gift cards or crypto to someone you met online. If they ask, report them.
        </div>
      )}

      <div className="flex-1 space-y-2 px-4 py-4">
        {messages.length === 0 && (
          <div className="py-10 text-center">
            <Photo src={other.photos[0]} name={other.display_name} className="mx-auto size-24 rounded-full ring-4 ring-ice" />
            <p className="mt-3 font-extrabold">You matched with {other.display_name}</p>
            <p className="text-sm text-steel">Ask about their trade or their week.</p>
          </div>
        )}
        {messages.map((m) => {
          const mine = m.sender === meId;
          const g = m.gift ? GIFTS[m.gift as keyof typeof GIFTS] : null;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[78%] rounded-3xl px-4 py-2.5 text-[15px] ${mine ? "rounded-br-md bg-blue text-white" : "rounded-bl-md bg-white shadow-soft"}`}>
                {g && <p className="text-3xl">{g.emoji}</p>}
                <p className="whitespace-pre-wrap">{m.body}</p>
                <p className={`mt-0.5 text-[10px] ${mine ? "text-white/70" : "text-steel"}`}>
                  {new Date(m.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <div className="sticky bottom-24 px-4 pb-2">
        {locked ? (
          <div className="rounded-3xl bg-white p-5 text-center shadow-card">
            <p className="font-extrabold">Chat is a Deluxe feature</p>
            <p className="mt-1 text-sm text-steel">Upgrade for unlimited chat, or unlock all your chats for 24 hours with coins. You can always reply when a Deluxe or VIP member writes first.</p>
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/pricing" className={btn.primary}>Get Deluxe</Link>
              <button onClick={chatPass} disabled={pending || coins < 3} className={btn.outline}>
                24-hour chat pass · <CoinIcon className="size-4" /> 3
              </button>
            </div>
            {error && <p className="mt-2 text-sm font-semibold text-red-600">{error}</p>}
          </div>
        ) : (
          <>
            {typingWarning && (
              <p className="mb-2 rounded-2xl bg-amber/15 p-2.5 text-xs font-semibold">
                Heads up: keep money and contact info off the table until you&apos;ve met in person and feel safe.
              </p>
            )}
            {error && <p className="mb-2 text-sm font-semibold text-red-600">{error}</p>}
            {gifts && (
              <div className="pop-in mb-2 flex justify-around rounded-3xl bg-white p-3 shadow-card">
                {Object.entries(GIFTS).map(([k, g]) => (
                  <button key={k} onClick={() => gift(k as keyof typeof GIFTS)} className="flex flex-col items-center rounded-2xl px-3 py-1 hover:bg-ice">
                    <span className="text-3xl">{g.emoji}</span>
                    <span className="text-xs font-bold">{g.label}</span>
                    <span className="flex items-center gap-0.5 text-[11px] font-bold text-steel"><CoinIcon className="size-3" />{g.cost}</span>
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={send} className="flex items-center gap-2 rounded-full bg-white p-1.5 shadow-card ring-1 ring-line">
              <button type="button" onClick={() => setGifts((v) => !v)} aria-label="Send a gift" className="grid size-10 place-items-center rounded-full bg-ice text-lg">🎁</button>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" maxLength={2000} className="min-w-0 flex-1 bg-transparent px-2 text-[15px] outline-none" />
              <button disabled={pending || !text.trim()} aria-label="Send" className="bg-blue-gradient grid size-10 place-items-center rounded-full text-white disabled:opacity-50">
                <SendIcon />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
