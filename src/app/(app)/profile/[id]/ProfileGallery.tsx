"use client";
import { type ReactNode, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CaretLeftIcon, CaretRightIcon, HeartIcon } from "@phosphor-icons/react";
import { Photo, btn, inputCls } from "@/components/ui";
import { useInterest } from "./Interest";
import { likeAction } from "../../actions";

export function ContentLike({ id, subject }: { id: string; subject: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const [message, setMessage] = useState("");
  const router = useRouter();
  const interest = useInterest();
  if (interest.liked) return null;
  const prefix = "Liked " + Array.from(subject).slice(0, 70).join("");
  const limit = Math.max(0, Math.min(120, 200 - prefix.length - 3));
  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={interest.busy}
        aria-label={"Like " + subject + " with an optional note"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 py-1.5 text-sm font-bold text-blue"
      >
        <HeartIcon size={18} />
        {open ? "Close" : "Like with a note"}
      </button>
      {open && (
        <div className="space-y-2">
          <input
            aria-label={"Note about " + subject}
            className={inputCls}
            maxLength={limit}
            placeholder="Add a comment (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <p className="text-xs text-steel">
            Sends one profile like. Your note appears when they reveal you. {note.length}/{limit}
          </p>
          <button
            className={btn.primary}
            disabled={busy || interest.busy}
            onClick={() => {
              if (!interest.begin("like")) return;
              setMessage("");
              start(async () => {
                try {
                  const text = note.trim().slice(0, limit);
                  const result = await likeAction(id, "like", prefix + (text ? " · " + text : ""));
                  interest.finish(result.ok, result.ok && result.data === true);
                  if (!result.ok) return setMessage(result.error);
                  setOpen(false);
                  if (result.data !== true) router.refresh();
                } catch {
                  interest.finish(false);
                  setMessage("Couldn’t confirm your like. Refresh to check before trying again.");
                }
              });
            }}
          >
            {busy ? "Sending…" : "Send like"}
          </button>
        </div>
      )}
      {message && (
        <p className="text-sm font-semibold" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

export default function ProfileGallery({
  name,
  photos,
  captions,
  likeId,
  cover,
}: {
  cover: ReactNode;
  name: string;
  photos: string[];
  captions: Record<string, string>;
  likeId?: string;
}) {
  const [index, setIndex] = useState(0);
  const current = photos[index];
  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl max-sm:-mx-4 max-sm:-mt-5 max-sm:rounded-t-none">
        <Photo src={current} name={name} className="aspect-[4/5] max-h-[65dvh] w-full max-lg:aspect-square max-lg:max-h-[51dvh]" />
        {cover}
        {photos.length > 1 && (
          <>
            <div className="absolute top-4 right-4 max-lg:right-1/2 max-lg:translate-x-1/2 rounded-full bg-slate-950/60 px-3 py-1.5 text-xs font-bold text-white">
              {index + 1} / {photos.length}
            </div>
            {[-1, 1].map((direction) => (
              <button
                key={direction}
                aria-label={direction === 1 ? "Next photo" : "Previous photo"}
                onClick={() => setIndex((index + direction + photos.length) % photos.length)}
                className={
                  "absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white shadow-soft " +
                  (direction === 1 ? "right-3" : "left-3")
                }
              >
                {direction === 1 ? <CaretRightIcon size={19} /> : <CaretLeftIcon size={19} />}
              </button>
            ))}
          </>
        )}
      </div>
      {captions[current] && (
        <p aria-live="polite" className="mt-3 break-words text-sm font-medium">
          {captions[current]}
        </p>
      )}
      {photos.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {photos.map((src, i) => (
            <button
              key={src}
              aria-pressed={i === index}
              aria-label={"Show photo " + (i + 1)}
              className={"rounded-xl p-0.5 " + (i === index ? "ring-2 ring-blue" : "opacity-80")}
              onClick={() => setIndex(i)}
            >
              <Photo src={src} name={name} className="size-12 rounded-xl xl:size-14" />
            </button>
          ))}
        </div>
      )}
      {likeId && <ContentLike key={current} id={likeId} subject={"photo " + (index + 1)} />}
    </div>
  );
}
