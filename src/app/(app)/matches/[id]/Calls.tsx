"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  MicrophoneIcon,
  MicrophoneSlashIcon,
  PhoneIcon,
  PhoneDisconnectIcon,
  VideoCameraIcon,
  VideoCameraSlashIcon,
} from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";
import { relayForMatch } from "../relay";
import { describe, invitation, type Signal } from "../call-state";

type Session = {
  id: string;
  pc: RTCPeerConnection;
  stream: MediaStream;
  answering: boolean;
  published: boolean;
};

export function Calls({ id, me, name }: { id: string; me: string; name: string }) {
  const [incoming, setIncoming] = useState<Signal | null>(null);
  const [status, setStatus] = useState("");
  const [notice, setNotice] = useState("");
  const [muted, setMuted] = useState(false);
  const [video, setVideo] = useState(false);
  const [camera, setCamera] = useState(false);
  const [playback, setPlayback] = useState(false);
  const active = useRef<Session | null>(null);
  const pending = useRef<string | null>(null);
  const remote = useRef<HTMLVideoElement>(null);
  const local = useRef<HTMLVideoElement>(null);
  const deadline = useRef(0);
  const disconnected = useRef(0);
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
      pending.current = null;
      clearTimeout(deadline.current);
      clearTimeout(disconnected.current);
      const session = active.current;
      active.current = null;
      if (session) {
        session.stream.getTracks().forEach((t) => t.stop());
        session.pc.close();
        if (notify && session.published) void signal("end", session.id);
      }
      if (remote.current) remote.current.srcObject = null;
      if (local.current) local.current.srcObject = null;
      setMuted(false);
      setPlayback(false);
      setCamera(false);
      setVideo(false);
      setStatus("");
      setIncoming(null);
    },
    [signal],
  );

  useEffect(() => {
    const client = createClient();
    let alive = true;
    let revision = 0;
    function receive(row: Signal) {
      if (!alive) return;
      revision++;
      const session = active.current;
      const current = session?.id === row.session_id || pending.current === row.session_id;
      if (!row.offer || Date.parse(row.expires_at) <= Date.now()) {
        if (current) {
          stop(false);
          setNotice("The call ended.");
        }
        setIncoming((previous) => (previous?.session_id === row.session_id ? null : previous));
      } else if (invitation(row, me, Date.now()) && !pending.current && !session) {
        setIncoming(row);
        setNotice("");
      } else if (row.answer) {
        // Another device may have already answered the invitation.
        setIncoming((previous) => (previous?.session_id === row.session_id ? null : previous));
        if (
          row.caller === me &&
          session &&
          current &&
          !session.answering &&
          session.pc.signalingState === "have-local-offer"
        ) {
          session.answering = true;
          void session.pc.setRemoteDescription({ type: "answer", sdp: row.answer }).catch(() => {
            if (active.current === session) {
              stop();
              setNotice("The connection failed. Please try another call.");
            }
          });
        }
      }
    }
    async function check() {
      const version = revision;
      const { data, error } = await client
        .from("blue_date_calls")
        .select("*")
        .eq("match_id", id)
        .maybeSingle();
      if (!alive || revision !== version || error) return;
      if (data) receive(data as Signal);
      else if (active.current?.published) stop(false);
      else setIncoming(null);
    }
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
        if (state === "SUBSCRIBED") void check();
      });
    const onReturn = () => {
      if (!document.hidden) void check();
    };
    const hangup = () => stop();
    window.addEventListener("pagehide", hangup);
    document.addEventListener("visibilitychange", onReturn);
    // Recover missed answers and close calls when a block revokes signaling access.
    const timer = setInterval(() => {
      if (active.current?.published) void check();
    }, 8000);
    return () => {
      alive = false;
      window.removeEventListener("pagehide", hangup);
      document.removeEventListener("visibilitychange", onReturn);
      clearInterval(timer);
      stop();
      void client.removeChannel(channel);
    };
  }, [id, me, stop]);

  useEffect(() => {
    if (!incoming) return;
    const timer = setTimeout(
      () => setIncoming(null),
      Math.max(0, Date.parse(incoming.expires_at) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [incoming]);

  function play() {
    const target = remote.current;
    if (!target?.srcObject) return;
    void target
      .play()
      .then(() => setPlayback(false))
      .catch(() => {
        if (target.srcObject) setPlayback(true);
      });
  }

  async function begin(withVideo: boolean, invite?: Signal) {
    if (pending.current || active.current) return;
    if (invite && !invitation(invite, me, Date.now())) {
      setIncoming(null);
      setNotice("That invitation expired.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") {
      setNotice("Please open Blue Date in a browser with microphone and camera support over HTTPS.");
      return;
    }
    const key = invite?.session_id ?? crypto.randomUUID();
    const request = ++attempt.current;
    pending.current = key;
    setNotice("");
    setStatus("Connecting…");
    setIncoming(null);
    let stream: MediaStream | undefined;
    let failure = "Calling is unavailable right now. Try again later.";
    try {
      const iceServers = await relayForMatch(id);
      if (!iceServers?.length || request !== attempt.current) throw Error();
      failure = withVideo ? "Check camera and microphone permissions." : "Check microphone permissions.";
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: withVideo });
      if (request !== attempt.current) throw Error();
      failure = "Couldn’t establish a secure call. Check your connection and try again.";
      const pc = new RTCPeerConnection({ iceServers, iceTransportPolicy: "relay" });
      const session: Session = { id: key, stream, pc, answering: false, published: false };
      active.current = session;
      setCamera(withVideo);
      setVideo(withVideo);
      if (local.current && withVideo) local.current.srcObject = stream;
      for (const track of stream.getTracks()) pc.addTrack(track, stream);
      pc.ontrack = (e) => {
        if (!remote.current || active.current !== session) return;
        remote.current.srcObject = e.streams[0];
        play();
      };
      pc.onconnectionstatechange = () => {
        if (active.current !== session) return;
        clearTimeout(disconnected.current);
        if (pc.connectionState === "connected") {
          setStatus(withVideo ? "Video call" : "Voice call");
          clearTimeout(deadline.current);
          deadline.current = window.setTimeout(() => stop(), 3600000);
        } else if (pc.connectionState === "failed") {
          stop();
          setNotice("Connection lost.");
        } else if (pc.connectionState === "disconnected") {
          setStatus("Reconnecting…");
          disconnected.current = window.setTimeout(() => {
            stop();
            setNotice("Connection lost.");
          }, 12000);
        }
      };
      if (invite?.offer) await pc.setRemoteDescription({ type: "offer", sdp: invite.offer });
      const description = await describe(pc);
      if (request !== attempt.current) throw Error();
      failure = invite
        ? "The invitation has ended or was answered elsewhere."
        : "This conversation can’t take a call right now.";
      if (!(await signal(invite ? "answer" : "offer", key, description, withVideo))) throw Error();
      session.published = true;
      if (request !== attempt.current) {
        void signal("end", key);
        return;
      }
      pending.current = null;
      if (pc.connectionState !== "connected") {
        if (!invite) setStatus("Calling " + name + "…");
        clearTimeout(deadline.current);
        deadline.current = window.setTimeout(() => {
          stop();
          setNotice("No answer. Try again later.");
        }, 45000);
      }
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      if (request === attempt.current) {
        stop();
        setNotice(failure);
      }
    }
  }
  function toggle(kind: "audio" | "video") {
    const stream = active.current?.stream;
    if (!stream) return;
    if (kind === "audio") {
      stream.getAudioTracks().forEach((track) => {
        track.enabled = muted;
      });
      setMuted(!muted);
    } else {
      stream.getVideoTracks().forEach((track) => {
        track.enabled = !camera;
      });
      setCamera(!camera);
    }
  }

  return (
    <>
      <button
        disabled={!!status || !!incoming}
        aria-label="Audio call"
        title="Audio call"
        onClick={() => begin(false)}
        className="p-1 text-blue max-lg:grid max-lg:size-11 max-lg:shrink-0 max-lg:place-items-center"
      >
        <PhoneIcon size={20} />
      </button>
      <button
        disabled={!!status || !!incoming}
        aria-label="Video call"
        title="Video call"
        onClick={() => begin(true)}
        className="p-1 text-blue max-lg:grid max-lg:size-11 max-lg:shrink-0 max-lg:place-items-center"
      >
        <VideoCameraIcon size={20} />
      </button>
      <div
        className={
          status || incoming || notice
            ? "absolute inset-x-2 top-2 z-10 max-h-full overflow-auto rounded-2xl bg-[#092351] p-4 text-sm text-white shadow-card"
            : "hidden"
        }
      >
        {notice && (
          <p role="status">
            {notice}{" "}
            <button className="font-bold underline" onClick={() => setNotice("")}>
              Dismiss
            </button>
          </p>
        )}
        {incoming && (
          <>
            <p role="alert">
              {name} is inviting you to a {incoming.video ? "video" : "voice"} call.
            </p>
            <button
              className="mr-4 mt-3 rounded-full bg-blue px-5 py-3 font-bold"
              onClick={() => begin(incoming.video, incoming)}
            >
              Accept
            </button>
            <button
              onClick={async () => {
                if (await signal("end", incoming.session_id)) setIncoming(null);
                else setNotice("Unable to decline. Please check your connection.");
              }}
            >
              Decline
            </button>
          </>
        )}
        {status && (
          <div className="mb-2 flex items-center gap-2 max-lg:[&>button]:p-3">
            <span role="status" className="mr-auto min-w-0 truncate">
              {status}
            </span>
            <button
              className="rounded-full bg-white/15 p-2"
              aria-label={muted ? "Unmute microphone" : "Mute microphone"}
              onClick={() => toggle("audio")}
            >
              {muted ? <MicrophoneSlashIcon size={20} /> : <MicrophoneIcon size={20} />}
            </button>
            {video && (
              <button
                className="rounded-full bg-white/15 p-2"
                aria-label={camera ? "Turn camera off" : "Turn camera on"}
                onClick={() => toggle("video")}
              >
                {camera ? <VideoCameraIcon size={20} /> : <VideoCameraSlashIcon size={20} />}
              </button>
            )}
            <button onClick={() => stop()} aria-label="End call" className="rounded-full bg-red-600 p-2">
              <PhoneDisconnectIcon size={20} />
            </button>
          </div>
        )}
        {playback && (
          <button onClick={play} className="rounded-full bg-blue px-4 py-2">
            Tap to play call audio
          </button>
        )}
        <video
          autoPlay
          playsInline
          ref={remote}
          className={video ? "max-h-[36dvh] w-full rounded-xl" : "sr-only"}
        />
        <video
          autoPlay
          playsInline
          muted
          ref={local}
          className={camera ? "mt-1 max-h-24 w-24 rounded-xl" : "sr-only"}
        />
        {status && <p className="mt-1 text-xs text-white/80">Leaving this conversation ends the call.</p>}
      </div>
    </>
  );
}
