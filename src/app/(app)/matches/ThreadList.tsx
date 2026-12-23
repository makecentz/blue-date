"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArchiveIcon, CaretRightIcon, MagnifyingGlassIcon, PushPinIcon, ChatCircleDotsIcon, SealCheckIcon } from "@phosphor-icons/react";
import { Photo } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { messagePreview, type Conversation, type Msg } from "./types";

export function ThreadList({ initial, me, selected }: { initial: Conversation[]; me: string; selected?: string }) {
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState<"Inbox" | "Unread" | "Archived">(
    initial.find((t) => t.match_id === selected)?.archived ? "Archived" : "Inbox",
  );
  const archived = folder === "Archived";
  const [expanded, setExpanded] = useState(false);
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

  const filtered = initial
    .map((t) => {
      const msg = latest[t.match_id];
      return msg && (!t.last_at || Date.parse(msg.created_at) > Date.parse(t.last_at))
        ? { ...t, last_text: messagePreview(msg), last_sender: msg.sender, last_at: msg.created_at }
        : t;
    })
    .filter(
      (t) =>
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

  const isUnread = (row: Conversation) =>
    row.match_id !== selected && row.last_sender !== me && row.last_at &&
    (!row.seen_at || Date.parse(row.seen_at) < Date.parse(row.last_at));
  const inbox = filtered.filter((row) => !row.archived);
  const unreadCount = inbox.filter(isUnread).length;
  const visible = archived ? filtered.filter((row) => row.archived) : folder === "Unread" ? inbox.filter(isUnread) : inbox;
  return (
    <div className="flex h-full flex-col overflow-y-auto overscroll-contain">
      <div className="px-4 pt-4 sm:px-5">
        <div className="flex items-center justify-between">
          <h1 className="text-[27px] font-extrabold tracking-tight">{archived ? "Archived" : "Messages"}</h1>
          <button
            title={archived ? "Back to inbox" : "View archive"}
            aria-label={archived ? "Back to inbox" : "View archive"}
            className="grid size-11 place-items-center rounded-full border border-line text-ink hover:bg-ice"
            onClick={() => setFolder(archived ? "Inbox" : "Archived")}
          >
            {archived ? <ChatCircleDotsIcon size={20} /> : <ArchiveIcon size={20} />}
          </button>
        </div>
        <label className="mt-3 flex items-center gap-2 rounded-2xl bg-mist px-3 py-3 text-steel focus-within:ring-2 focus-within:ring-blue">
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
        {inbox.length > 0 && !archived && !search && (
          <section aria-label="Your matches" className="mt-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-extrabold tracking-tight">Your matches</h2>
              {inbox.length > 3 && (
                <button
                  className="flex min-h-10 items-center gap-1 text-xs font-bold text-blue"
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? "Show less" : "View all"} <CaretRightIcon size={14} weight="bold" />
                </button>
              )}
            </div>
            <div className={"-mx-1 mt-2 flex gap-3.5 p-1 " + (expanded ? "flex-wrap" : "overflow-x-auto")}>
              {inbox.map(({ match_id, other }) => (
                <Link key={match_id} href={"/matches/" + match_id} prefetch={false}
                  aria-label={"Chat with " + other.display_name} className="w-14 shrink-0 text-center">
                  <div className="rounded-full bg-linear-to-br from-[#68caff] to-blue p-0.5">
                    <Photo src={other.photos[0]} name={other.display_name} className="size-[52px] rounded-full border-2 border-white" />
                  </div>
                  <span className="mt-1 block truncate text-xs font-bold">{other.display_name}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
        <div role="group" aria-label="Filter conversations" className="mt-4 flex rounded-2xl bg-ice p-1">
          {(["Inbox", "Unread", "Archived"] as const).map((label) => (
            <button key={label} aria-pressed={folder === label} onClick={() => setFolder(label)}
              className="min-h-10 flex-1 rounded-[13px] px-1 text-xs font-bold text-steel aria-pressed:bg-white aria-pressed:text-blue aria-pressed:shadow-soft">
              {label}{label === "Unread" && unreadCount > 0 ? " " + unreadCount : ""}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-2 divide-y divide-line px-3 pb-3">
        {visible.map((row) => {
          const { other, match_id: id } = row;
          const unread = isUnread(row);
          return (
            <li key={id}>
              <Link
                href={"/matches/" + id}
                aria-current={selected === id ? "page" : undefined}
                className={`flex items-center gap-3 rounded-2xl px-2 py-3.5 transition ${selected === id ? "bg-ice" : "hover:bg-mist"}`}
              >
                <Photo src={other.photos[0]} name={other.display_name} className="size-[52px] shrink-0 rounded-full" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-base font-extrabold">{other.display_name}</span>
                    {other.id_verified && <SealCheckIcon size={17} weight="fill" aria-label="Verified" className="shrink-0 text-blue" />}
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
                      className={`min-w-0 flex-1 truncate text-sm ${unread ? "font-bold text-ink" : "text-steel"}`}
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
              : folder === "Unread"
                ? "You’re all caught up."
                : "Your matches will appear here. Send a like to start a conversation."}
          {!search && folder === "Inbox" && (
            <Link href="/discover" className="mt-3 block font-bold text-blue">
              Discover people
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
