"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { mediaLabels, mediaTypes, type MediaKind } from "@/lib/profile-details";
import { Field, inputCls } from "@/components/ui";
import { discardUpload, submitMedia } from "../profile-actions";
import { prepareProfilePhoto } from "@/lib/prepare-profile-photo";
import { PhotoConsent } from "@/components/PhotoConsent";

export default function Upload({ member, used, screening }: {
  member: string;
  used: Record<MediaKind, number>;
  screening: boolean;
}) {
  const [consent, setConsent] = useState(false);
  const [kind, setKind] = useState<MediaKind>("photo");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const router = useRouter();
  const size = kind === "video" ? 25 : 5;
  const full = used[kind] >= { photo: 9, private: 6, video: 1, voice: 1 }[kind];
  async function upload(file: File) {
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
      if (!result) unlinked = "";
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
          disabled={busy}
          onChange={(e) => {
            setKind(e.target.value as MediaKind);
            setConsent(false);
            setStatus("");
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
        <PhotoConsent checked={consent} onChange={setConsent} disabled={busy} />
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
            disabled={busy}
            className="w-full text-sm file:mr-3 file:rounded-full file:bg-blue file:px-4 file:py-2 file:font-semibold file:text-white"
            accept={mediaTypes[kind].join(",")}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
        </Field>
      )}
      {status && (
        <p role="status" className="text-sm font-bold">
          {status}
        </p>
      )}
    </>
  );
}
