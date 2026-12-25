"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PhoneIncomingIcon, VideoCameraIcon } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { invitation, type Signal } from "./call-state";

// Only show an invitation. Device permissions and acceptance happen in the matching chat.
export function IncomingCall({ me }: { me: string }) {
  const path = usePathname();
  const [ring, setRing] = useState<Signal | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const client = createClient();
    let alive = true;
    let revision = 0;
    function receive(row: Signal) {
      if (!alive) return;
      revision++;
      if (invitation(row, me, Date.now())) {
        setRing(row);
        setError(false);
      } else setRing((previous) => (previous?.session_id === row.session_id ? null : previous));
    }
    async function check() {
      const version = revision;
      const { data, error } = await client
        .from("blue_date_calls")
        .select("*")
        .neq("caller", me)
        .not("offer", "is", null)
        .is("answer", null)
        .gt("expires_at", new Date().toISOString())
        .order("expires_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!alive || version !== revision || error) return;
      if (data) receive(data as Signal);
      else setRing(null);
    }
    const channel = client
      .channel("ring-" + me)
      .on("postgres_changes", { event: "*", schema: "public", table: "blue_date_calls" }, ({ new: row }) => {
        if ("session_id" in row) receive(row as Signal);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void check();
      });
    const onReturn = () => {
      if (!document.hidden) void check();
    };
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onReturn);
      void client.removeChannel(channel);
    };
  }, [me]);
  useEffect(() => {
    if (!ring) return;
    const timer = setTimeout(() => setRing(null), Math.max(0, Date.parse(ring.expires_at) - Date.now()));
    return () => clearTimeout(timer);
  }, [ring]);
  if (!ring || path === "/matches/" + ring.match_id) return null;
  const Icon = ring.video ? VideoCameraIcon : PhoneIncomingIcon;
  async function decline(row: Signal) {
    const { error } = await createClient().rpc("blue_date_call", {
      mid: row.match_id,
      operation: "end",
      call_id: row.session_id,
      description: null,
      camera: false,
    });
    if (error) setError(true);
    else setRing((prev) => (prev?.session_id === row.session_id ? null : prev));
  }
  return (
    <aside
      role="status"
      className="fixed right-4 top-20 z-40 max-w-[calc(100vw-2rem)] rounded-2xl bg-[#092351] px-5 py-4 text-white shadow-card"
    >
      <p className="flex items-center gap-2 font-bold">
        <Icon size={21} />
        Incoming {ring.video ? "video" : "voice"} call
      </p>
      <div className="mt-3 flex items-center gap-4 text-sm font-bold">
        <Link href={"/matches/" + ring.match_id} className="rounded-full bg-blue px-5 py-2.5">
          View in chat
        </Link>
        <button onClick={() => decline(ring)} className="px-1 py-2.5">
          Decline
        </button>
      </div>
      {error && <p className="mt-1 text-xs">Couldn’t decline. Try again in chat.</p>}
    </aside>
  );
}
