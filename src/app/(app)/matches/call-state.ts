export type Signal = {
  match_id: string;
  session_id: string;
  caller: string;
  video: boolean;
  offer: string | null;
  answer: string | null;
  expires_at: string;
};

export function invitation(row: Signal, me: string, now: number) {
  return row.caller !== me && Boolean(row.offer) && !row.answer && Date.parse(row.expires_at) > now;
}

// Gather a complete relay-only description before signaling. Never fall back to direct ICE.
export async function describe(pc: RTCPeerConnection) {
  await pc.setLocalDescription();
  if (pc.iceGatheringState !== "complete") {
    await new Promise<void>((resolve, reject) => {
      function finish(ok: boolean) {
        clearTimeout(timeout);
        pc.removeEventListener("icegatheringstatechange", check);
        if (ok) resolve();
        else reject(Error("Relay unavailable"));
      }
      function check() {
        if (pc.iceGatheringState === "complete") finish(true);
      }
      const timeout = setTimeout(() => finish(false), 14000);
      pc.addEventListener("icegatheringstatechange", check);
      check();
    });
  }
  const sdp = pc.localDescription?.sdp;
  const candidates = sdp?.split(/\r?\n/).filter((line) => line.startsWith("a=candidate:"));
  if (!sdp || !candidates?.length || candidates.some((line) => !line.includes(" typ relay")))
    throw Error("Relay unavailable");
  return sdp;
}
