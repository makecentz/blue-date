import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/session";
import { btn } from "@/components/ui";
import {
  ChatCircleDotsIcon,
  CompassIcon,
  ShieldCheckIcon,
  CalendarBlankIcon,
} from "@phosphor-icons/react/ssr";
import { configuredRelay } from "./turn";
import { ThreadList } from "./ThreadList";
import { Chat } from "./[id]/Chat";
import { NO_CHAT, type ChatAccess } from "@/lib/chat-access";
import type { Contact, Conversation, Msg, Presence, Reaction, Thread } from "./types";

export async function Inbox({ selected }: { selected?: string }) {
  const { supabase, profile } = await requireMember();
  const { data, error } = await supabase.rpc("blue_date_inbox");
  if (error) throw new Error("We couldn’t load your inbox. Try refreshing the page.");
  const threads = data as Thread[];
  // Bound PostgREST query strings for busy inboxes.
  const batches = Array.from({ length: Math.ceil(threads.length / 80) }, (_, index) =>
    threads.slice(index * 80, (index + 1) * 80).map((t) => t.partner),
  );
  const contacts = await Promise.all(
    batches.map(async (ids) => {
      const { data } = await supabase
        .from("public_profiles")
        .select("id,photos,display_name,trade,age,city,state,id_verified,bio,relationship_goal,schedule")
        .in("id", ids)
        .throwOnError();
      return data as Contact[];
    }),
  );
  const people = new Map(contacts.flat().map((p) => [p.id, p]));
  const rows: Conversation[] = threads.flatMap((t) => {
    const other = people.get(t.partner);
    return other ? [{ ...t, other }] : [];
  });
  const active = rows.find((r) => r.match_id === selected);
  if (selected && !active) notFound();
  const detail =
    active &&
    (await Promise.all([
      supabase
        .from("messages")
        .select("id,match_id,sender,body,gift,created_at,reply_to,media_type")
        .eq("match_id", active.match_id)
        .order("id", { ascending: false })
        .limit(80)
        .throwOnError(),
      supabase
        .from("blue_date_chat_presence")
        .select("member,accept_media,read_at,typing_until")
        .eq("match_id", active.match_id)
        .throwOnError(),
      supabase
        .from("blue_date_chat_reactions")
        .select("member,message_id,reaction")
        .eq("match_id", active.match_id)
        .throwOnError(),
      supabase.rpc("shared_times").eq("member", active.partner).maybeSingle<{ slots: string[] }>(),
      supabase.rpc("blue_date_chat_access").eq("mid", active.match_id).maybeSingle<ChatAccess>().throwOnError(),
    ]));

  return (
    <section
      aria-label="Messages"
      className="member-inbox @container overflow-hidden rounded-3xl border border-line bg-white shadow-soft"
      data-thread={active ? "open" : undefined}
    >
      <div className="flex h-[calc(100dvh-12rem)] min-h-[26rem] md:h-[calc(100dvh-9rem)]">
        <aside
          className={`w-full min-w-0 shrink-0 @2xl:block @2xl:w-64 @2xl:border-r @2xl:border-line @4xl:w-72 ${selected ? "hidden" : ""}`}
        >
          <ThreadList initial={rows} me={profile.id} selected={selected} />
        </aside>
        {active && detail ? (
          <Chat
            key={active.match_id}
            thread={active}
            meId={profile.id}
            initial={(detail[0].data as Msg[]).reverse()}
            presence={detail[1].data as Presence[]}
            reactions={detail[2].data as Reaction[]}
            slots={detail[3].data?.slots ?? []}
            access={detail[4].data ?? NO_CHAT}
            callsEnabled={Boolean(configuredRelay())}
          />
        ) : (
          <div className="relative hidden min-w-0 flex-1 flex-col items-center justify-center overflow-auto bg-linear-to-tr from-ice/60 via-white to-ice/60 p-8 text-center @2xl:flex">
            <div className="relative mb-7 flex w-48 justify-center text-blue">
              <div className="absolute left-2 top-9 rotate-[-12deg] rounded-2xl border border-line bg-white p-3 shadow-soft">
                <CalendarBlankIcon size={28} />
              </div>
              <span className="bg-blue-gradient grid size-24 rotate-6 place-items-center rounded-[2rem] text-white shadow-card">
                <ChatCircleDotsIcon weight="fill" size={52} />
              </span>
              <div className="absolute right-3 bottom-0 rotate-12 rounded-2xl border border-line bg-white p-3 shadow-soft">
                <ShieldCheckIcon size={24} />
              </div>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight">
              {rows.length ? "Pick up a conversation" : "Who’s free for coffee?"}
            </h2>
            <p className="mt-2 max-w-xs text-sm leading-relaxed text-steel">
              {rows.length
                ? "Choose a match to chat, check when you’re both free or plan your first date."
                : "When you like each other, you can chat here once you both have Deluxe or VIP."}
            </p>
            <Link
              href={rows.length ? "/matches/" + rows[0].match_id : "/discover"}
              className={btn.primary + " mt-6"}
            >
              {rows.length ? (
                "Open first conversation"
              ) : (
                <>
                  <CompassIcon size={19} /> Discover people
                </>
              )}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
