"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArchiveIcon, MagnifyingGlassIcon, PushPinIcon, ChatCircleDotsIcon } from "@phosphor-icons/react";
import { Photo } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { messagePreview, type Conversation, type Msg } from "./types";

export function ThreadList({ initial, me, selected }: { initial: Conversation[]; me: string; selected?: string }) {
  const [search, setSearch] = useState("");
  const [archived, setArchived] = useState(initial.find((t) => t.match_id === selected)?.archived ?? false);
  const [latest, setLatest] = useState<Record<string, Msg>>({});
  useEffect(() => {
    const db = createClient();
    const channel = db
      .channel("inbox-" + me)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, ({ new: row }) => {
        const msg = row as Msg;
        setLatest((prev) => ({ ...prev, [msg.match_id]: msg }));
      })
      .subscribe();
    return () => {
      void db.removeChannel(channel);
    };
  }, [me]);

  const visible = initial
    .map((t) => {
      const msg = latest[t.match_id];
      return msg && (!t.last_at || Date.parse(msg.created_at) > Date.parse(t.last_at))
        ? { ...t, last_text: messagePreview(msg), last_sender: msg.sender, last_at: msg.created_at }
        : t;
    })
    .filter(
      (t) =>
        t.archived === archived &&
        [t.other.display_name, t.other.trade, t.last_text]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        Date.parse(b.last_at || b.matched_at) - Date.parse(a.last_at || a.matched_at),
    );

  return (
    <div className="flex h-full flex-col">
      <div className="p-5 pb-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight">{archived ? "Archived" : "Messages"}</h1>
          <button
            title={archived ? "Back to inbox" : "View archive"}
            aria-label={archived ? "Back to inbox" : "View archive"}
            className="rounded-full bg-ice p-2.5 text-blue hover:bg-blue hover:text-white max-lg:p-3"
            onClick={() => setArchived(!archived)}
          >
            {archived ? <ChatCircleDotsIcon size={20} /> : <ArchiveIcon size={20} />}
          </button>
        </div>
        <label className="mt-4 flex items-center gap-2 rounded-xl bg-mist px-3 py-2.5 text-steel focus-within:ring-2 focus-within:ring-blue">
          <MagnifyingGlassIcon size={17} />
          <input
            type="search"
            aria-label="Search conversations"
            placeholder="Search conversations"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
          />
        </label>
      </div>
      <ul className="min-h-0 overflow-y-auto px-2 pb-3">
        {visible.map((row) => {
          const { other, match_id: id } = row;
          const unread =
            id !== selected &&
            row.last_sender !== me &&
            row.last_at &&
            (!row.seen_at || Date.parse(row.seen_at) < Date.parse(row.last_at));
          return (
            <li key={id}>
              <Link
                href={"/matches/" + id}
                aria-current={selected === id ? "page" : undefined}
                className={`flex items-center gap-3 rounded-2xl px-3 py-4 transition ${selected === id ? "bg-ice" : "hover:bg-mist"}`}
              >
                <Photo src={other.photos[0]} name={other.display_name} className="size-12 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-sm font-extrabold">{other.display_name}</span>
                    {row.pinned && <PushPinIcon size={14} weight="fill" className="shrink-0 text-blue" />}
                    <time suppressHydrationWarning className="ml-auto shrink-0 text-[11px] text-steel">
                      {new Date(row.last_at || row.matched_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </time>
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    <span
                      className={`min-w-0 flex-1 truncate text-xs ${unread ? "font-bold text-ink" : "text-steel"}`}
                    >
                      {row.last_sender === me ? "You: " : ""}
                      {row.last_text || "New match · Say hello"}
                    </span>
                    {unread && <span aria-label="Unread" className="size-2 rounded-full bg-blue" />}
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {!visible.length && (
        <div className="mx-5 overflow-y-auto border-t border-line py-6 text-sm leading-relaxed text-steel">
          {search
            ? "No conversations found."
            : archived
              ? "Your archived chats will appear here."
              : "Your matches will appear here. Send a like to start a conversation."}
          {!search && !archived && (
            <Link href="/discover" className="mt-3 block font-bold text-blue">
              Discover people
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
