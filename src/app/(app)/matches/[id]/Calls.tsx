"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PhoneIcon, PhoneDisconnectIcon, VideoCameraIcon } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { relayForMatch } from "../relay";

type Signal = {
  session_id: string;
  caller: string;
  video: boolean;
  offer: string | null;
  answer: string | null;
  expires_at: string;
};
type Session = { id: string; video: boolean; pc: RTCPeerConnection; stream: MediaStream };

// Send one complete SDP so no candidates are lost while the other person decides.
async function describe(pc: RTCPeerConnection) {
  await pc.setLocalDescription();
  if (pc.iceGatheringState !== "complete")
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(reject, 14000);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === "complete") {
          clearTimeout(timeout);
          resolve();
        }
      };
    });
  const sdp = pc.localDescription?.sdp;
  if (!sdp || !sdp.includes(" typ relay")) throw Error();
  return sdp;
}

export function Calls({ id, me, name }: { id: string; me: string; name: string }) {
  const [incoming, setIncoming] = useState<Signal | null>(null);
  const [status, setStatus] = useState("");
  const [failure, setFailure] = useState(false);
  const active = useRef<Session | null>(null);
  const remote = useRef<HTMLVideoElement>(null);
  const local = useRef<HTMLVideoElement>(null);
  const deadline = useRef(0);
  const attempt = useRef(0);
  const signal = useCallback(
    async (operation: string, call_id: string, description: string | null = null, camera = false) => {
      const result = await createClient().rpc("blue_date_call", {
        mid: id,
        operation,
        call_id,
        description,
        camera,
      });
      return !result.error;
    },
    [id],
  );
  const stop = useCallback(
    (notify = true) => {
      attempt.current++;
      clearTimeout(deadline.current);
      const session = active.current;
      active.current = null;
      if (session) {
        session.stream.getTracks().forEach((t) => t.stop());
        session.pc.close();
        if (notify) void signal("end", session.id);
      }
      setStatus("");
      setIncoming(null);
    },
    [signal],
  );
  useEffect(() => {
    const client = createClient();
    const receive = (row: Signal) => {
      const session = active.current;
      if (!row.offer || Date.parse(row.expires_at) <= Date.now()) {
        if (session?.id === row.session_id) stop(false);
        setIncoming((v) => (v?.session_id === row.session_id ? null : v));
      } else if (row.caller !== me && !session && !row.answer) {
        setIncoming(row);
        clearTimeout(deadline.current);
        deadline.current = window.setTimeout(() => setIncoming(null), Date.parse(row.expires_at) - Date.now());
      } else if (
        row.answer &&
        session?.id === row.session_id &&
        session.pc.signalingState === "have-local-offer"
      ) {
        void session.pc.setRemoteDescription({ type: "answer", sdp: row.answer }).catch(() => {
          stop();
          setFailure(true);
        });
      }
    };
    const channel = client
      .channel("calls-" + id)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "blue_date_calls", filter: "match_id=eq." + id },
        ({ new: row }) => {
          if ("session_id" in row) receive(row as Signal);
        },
      )
      .subscribe((state) => {
        if (state === "SUBSCRIBED")
          void client
            .from("blue_date_calls")
            .select("*")
            .eq("match_id", id)
            .maybeSingle()
            .then(({ data }) => {
              if (data) receive(data);
            });
      });
    const hangup = () => stop();
    window.addEventListener("pagehide", hangup);
    return () => {
      window.removeEventListener("pagehide", hangup);
      stop();
      void client.removeChannel(channel);
    };
  }, [id, me, stop]);

  async function begin(video: boolean, invite?: Signal) {
    const request = ++attempt.current;
    setFailure(false);
    setStatus("Connecting…");
    setIncoming(null);
    let stream: MediaStream | undefined;
    try {
      const relay = await relayForMatch(id);
      if (!relay || request !== attempt.current) throw Error();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video });
      if (request !== attempt.current) throw Error();
      const pc = new RTCPeerConnection({ iceServers: [relay], iceTransportPolicy: "relay" });
      const key = invite?.session_id ?? crypto.randomUUID();
      active.current = { id: key, video, pc, stream };
      if (local.current) local.current.srcObject = stream;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream!));
      pc.ontrack = (e) => {
        if (remote.current) remote.current.srcObject = e.streams[0];
      };
      pc.onconnectionstatechange = () => {
        if (active.current?.pc !== pc) return;
        if (pc.connectionState === "connected") {
          setStatus(video ? "Video call" : "Audio call");
          clearTimeout(deadline.current);
          deadline.current = window.setTimeout(() => stop(), 3600000);
        } else if (pc.connectionState === "failed") {
          stop();
          setFailure(true);
        }
      };
      if (invite?.offer) await pc.setRemoteDescription({ type: "offer", sdp: invite.offer });
      const description = await describe(pc);
      if (request !== attempt.current) throw Error();
      if (!(await signal(invite ? "answer" : "offer", key, description, video))) throw Error();
      if (request !== attempt.current) {
        void signal("end", key);
        return;
      }
      if (!invite) setStatus("Calling " + name + "…");
      clearTimeout(deadline.current);
      if (pc.connectionState !== "connected") deadline.current = window.setTimeout(() => stop(), 45000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (request === attempt.current) {
        stop();
        setFailure(true);
      }
    }
  }

  return (
    <>
      <button disabled={!!status} aria-label="Audio call" onClick={() => begin(false)} className="p-1 text-blue">
        <PhoneIcon size={20} />
      </button>
      <button disabled={!!status} aria-label="Video call" onClick={() => begin(true)} className="p-1 text-blue">
        <VideoCameraIcon size={20} />
      </button>
      <div
        className={
          status || incoming || failure
            ? "absolute inset-x-2 top-2 z-10 max-h-full overflow-auto rounded-2xl bg-navy p-4 text-sm text-white shadow-card"
            : "hidden"
        }
      >
        {failure && (
          <button onClick={() => setFailure(false)}>
            Couldn’t connect. Check device permissions and try again. Dismiss
          </button>
        )}
        {incoming && (
          <>
            <p>
              {name} is inviting you to a {incoming.video ? "video" : "voice"} call.
            </p>
            <button className="mr-4 mt-3 font-bold" onClick={() => begin(incoming.video, incoming)}>
              Accept
            </button>
            <button
              onClick={() => {
                void signal("end", incoming.session_id);
                setIncoming(null);
              }}
            >
              Decline
            </button>
          </>
        )}
        {status && (
          <div className="mb-2 flex items-center justify-between gap-1">
            <span>{status}</span>
            <button onClick={() => stop()} aria-label="End call" className="rounded-full bg-red-600 p-2">
              <PhoneDisconnectIcon size={20} />
            </button>
          </div>
        )}
        <video autoPlay playsInline ref={remote} className="max-h-[36dvh] w-full rounded-xl" />
        <video autoPlay playsInline muted ref={local} className="mt-1 max-h-24 w-24 rounded-xl" />
      </div>
    </>
  );
}
