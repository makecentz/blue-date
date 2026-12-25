"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { mediaLabels, mediaTypes, type MediaKind } from "@/lib/profile-details";
import { btn, Field, inputCls } from "@/components/ui";
import { discardUpload, submitMedia } from "../profile-actions";
import { prepareProfilePhoto } from "@/lib/prepare-profile-photo";
import { PhotoConsent } from "@/components/PhotoConsent";

export default function Upload({ member, used, screening, initialKind, previewOnly }: {
  previewOnly: boolean;
  initialKind: MediaKind;
  member: string;
  used: Record<MediaKind, number>;
  screening: boolean;
}) {
  const [selection, setSelection] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    if (selection) return () => URL.revokeObjectURL(selection.url);
  }, [selection]);
  const [consent, setConsent] = useState(false);
  const kind = initialKind;
  const [switching, switchType] = useTransition();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const router = useRouter();
  const size = kind === "video" ? 25 : 5;
  const full = used[kind] >= { photo: 9, private: 6, video: 1, voice: 1 }[kind];
  function preview(file: File) {
    setStatus("");
    setSelection(null);
    if (!mediaTypes[kind].includes(file.type) || file.size > size * 1024 ** 2 || !file.size)
      return setStatus("Check the file format and size.");
    setSelection({ file, url: URL.createObjectURL(file) });
  }

  async function upload(file: File) {
    if (previewOnly || busy || switching || full) return;
    const share = screening && kind === "photo" && consent;
    setConsent(false);
    if (!mediaTypes[kind].includes(file.type) || file.size > size * 1024 ** 2)
      return setStatus("Check the file format and size.");
    setBusy(true);
    setStatus("Uploading…");
    let unlinked = "";
    try {
      const image = kind === "photo" || kind === "private";
      const clean = image ? await prepareProfilePhoto(file) : file;
      const name = (kind === "photo" ? "review-" : "media-") + crypto.randomUUID();
      const path = member + "/" + name + "." + (image ? "jpg" : file.type.split("/")[1]);
      const { error } = await createClient()
        .storage.from("blue-date-profiles")
        .upload(path, clean, { contentType: clean.type });
      if (error) throw error;
      unlinked = path;
      const result = await submitMedia(kind, path, share);
      if (!result) {
        unlinked = "";
        setSelection(null);
      }
      setStatus(result || "Added to the review queue.");
      router.refresh();
    } catch {
      setStatus("Your upload failed. Check the file and try again.");
    } finally {
      if (unlinked) await discardUpload(unlinked).catch(() => undefined);
      setBusy(false);
    }
  }
  return (
    <>
      <Field label="Upload type">
        <select
          value={kind}
          className={inputCls}
          disabled={busy || switching}
          onChange={(e) => {
            const next = e.target.value as MediaKind;
            const query = next === "voice" ? "tab=photo&add=voice" : "tab=" + next + "&add=1";
            switchType(() => router.replace("/account/media?" + query + "#upload"));
          }}
        >
          {(Object.keys(mediaLabels) as MediaKind[]).map((k) => (
            <option key={k} value={k}>
              {mediaLabels[k]}
            </option>
          ))}
        </select>
      </Field>
      {screening && kind === "photo" && !full && (
        <PhotoConsent checked={consent} onChange={setConsent} disabled={busy || switching} />
      )}
      {full ? (
        <p className="text-sm font-semibold">
          You’ve reached the limit for this upload type. Remove a file to make room.
        </p>
      ) : (
        <Field
          label={"Choose a file up to " + size + " MB"}
          hint={mediaTypes[kind].map((t) => t.split("/")[1].toUpperCase()).join(", ")}
        >
          <input
            type="file"
            disabled={busy || switching}
            className="w-full text-sm file:mr-3 file:rounded-full file:bg-blue file:px-4 file:py-2 file:font-semibold file:text-white"
            accept={mediaTypes[kind].join(",")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) preview(f);
              e.target.value = "";
            }}
          />
        </Field>
      )}
      {selection && !full && (
        <div className="space-y-3 rounded-2xl bg-mist p-3">
          {kind === "voice" ? (
            <audio controls className="w-full" src={selection.url} />
          ) : kind === "video" ? (
            <video controls playsInline className="max-h-64 w-full rounded-xl" src={selection.url} />
          ) : (
            // This local object URL must stay inside the device.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="max-h-64 w-full rounded-xl object-contain" src={selection.url} alt="Selected photo preview" />
          )}
          {!previewOnly && (
            <button className={btn.primary + " w-full"} type="button" disabled={busy || switching} onClick={() => void upload(selection.file)}>
              {busy ? "Uploading…" : "Submit for review"}
            </button>
          )}
          <button type="button" disabled={busy || switching} className="min-h-11 w-full text-sm font-bold text-blue"
            onClick={() => { setSelection(null); setStatus(""); setConsent(false); }}>
            Discard preview
          </button>
        </div>
      )}
      {status && (
        <p role="status" className="text-sm font-bold">
          {status}
        </p>
      )}
    </>
  );
}
