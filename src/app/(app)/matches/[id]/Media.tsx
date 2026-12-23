"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, MicrophoneIcon, StopCircleIcon, PaperPlaneRightIcon, XIcon } from "@phosphor-icons/react";
import type { Msg } from "../types";

async function prepare(file: File) {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.floor(bitmap.width * scale);
  canvas.height = Math.floor(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject()), "image/jpeg", 0.84),
  );
}

export function Media({ id, sent, error }: { id: string; sent: (m: Msg) => void; error: (s: string) => void }) {
  const [clip, setClip] = useState<Blob>();
  const [preview, setPreview] = useState("");
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(0);
  const attached = useRef(false);
  useEffect(() => {
    attached.current = true;
    return () => {
      attached.current = false;
      clearTimeout(timer.current);
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(() => {
    if (!clip) return;
    const url = URL.createObjectURL(clip);
    queueMicrotask(() => setPreview(url));
    return () => URL.revokeObjectURL(url);
  }, [clip]);

  async function record() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    setBusy(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!attached.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const rec = new MediaRecorder(stream);
      recorder.current = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        rec.stream.getTracks().forEach((t) => t.stop());
        clearTimeout(timer.current);
        setRecording(false);
        setClip(new Blob(chunks, { type: rec.mimeType }));
      };
      rec.start();
      setRecording(true);
      timer.current = window.setTimeout(() => {
        if (rec.state === "recording") rec.stop();
      }, 45000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      error("Check your browser’s microphone settings and try again.");
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    if (!clip) return;
    setBusy(true);
    try {
      const response = await fetch("/matches/media?match=" + id, { method: "POST", body: clip });
      if (!response.ok) throw Error();
      sent(await response.json());
      setClip(undefined);
    } catch {
      error("Check that your match still accepts media and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="my-2 flex flex-wrap items-center gap-3 text-sm font-bold text-blue max-lg:[&>button]:min-h-11 max-lg:[&>button]:min-w-11">
      <input
        hidden
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (file.size > 12_000_000) return error("Choose a smaller photo.");
          try {
            setClip(await prepare(file));
          } catch {
            error("Try a JPEG, PNG or GIF instead.");
          }
        }}
      />
      {clip ? (
        <>
          {clip.type.startsWith("audio/") ? (
            <audio className="max-w-full" controls src={preview} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Preview" className="max-h-28 rounded-xl" />
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setPreview("");
              setClip(undefined);
            }}
            aria-label="Discard media"
          >
            <XIcon size={18} />
          </button>
          {clip.size > 3_000_000 ? (
            <span className="text-red-600">Maximum size 3 MB</span>
          ) : (
            <button type="button" disabled={busy} onClick={send} className="flex items-center gap-1">
              <PaperPlaneRightIcon size={17} />
              {busy ? "Sending…" : "Send attachment"}
            </button>
          )}
        </>
      ) : (
        <>
          {!recording && (
            <button
              type="button"
              className="flex items-center gap-1"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              <ImageIcon size={18} /> Photo or GIF
            </button>
          )}
          <button type="button" disabled={busy} className="flex items-center gap-1" onClick={record}>
            {recording ? (
              <>
                <StopCircleIcon size={20} /> Stop and preview
              </>
            ) : (
              <>
                <MicrophoneIcon size={18} /> Voice note
              </>
            )}
          </button>
        </>
      )}
    </div>
  );
}

export function Attachment({ message, mine }: { message: Msg; mine: boolean }) {
  const [visible, show] = useState(mine);
  const src = "/matches/media?id=" + message.id;
  if (message.media_type?.startsWith("audio/"))
    return <audio controls preload="none" className="max-w-full" src={src} />;
  if (!visible)
    return (
      <button className="flex items-center gap-1 py-2 font-bold text-blue" onClick={() => show(true)}>
        <ImageIcon size={20} /> Reveal photo
      </button>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="Chat attachment" className="max-h-64 rounded-xl object-contain" />;
}
