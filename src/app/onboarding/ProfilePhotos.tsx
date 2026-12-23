"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeftIcon, ArrowRightIcon, ImagesIcon, PlusIcon, StarIcon, XIcon } from "@phosphor-icons/react";
import { Photo } from "@/components/ui";

type Props = {
  photos: string[];
  busy: boolean;
  add: (files: File[]) => Promise<void>;
  remove: (url: string) => void;
  reorder: (value: string[]) => void;
};

export function ProfilePhotos({ photos, busy, add, remove, reorder }: Props) {
  const [selected, select] = useState<number | null>(null);
  const [dragging, drag] = useState<number | null>(null);
  const [over, hover] = useState<number | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function move(from: number, to: number) {
    if (from === to || from < 0 || from >= photos.length || to < 0 || to >= photos.length || busy) return;
    const next = [...photos];
    const [url] = next.splice(from, 1);
    next.splice(to, 0, url);
    reorder(next);
    select(to);
  }

  function begin(event: PointerEvent<HTMLButtonElement>, index: number) {
    if (!event.isPrimary || event.button !== 0 || busy) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    timer.current = window.setTimeout(() => {
      drag(index);
      select(index);
    }, 300);
  }

  function target(event: PointerEvent<HTMLButtonElement>) {
    const tile = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-photo-tile]");
    return tile ? Number(tile.dataset.photoTile) : null;
  }

  function cancel() {
    window.clearTimeout(timer.current);
    drag(null);
    hover(null);
  }

  const cells = Math.min(9, Math.max(6, photos.length + 1));
  return (
    <div>
      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: cells }, (_, i) => {
          const src = photos[i];
          const shape = i === 0 ? "col-span-2 row-span-2" : "aspect-square";
          return src ? (
            <div data-photo-tile={i} key={src} className={"relative " + shape}>
              <button
                type="button"
                aria-pressed={selected === i}
                aria-label={"Arrange photo " + (i + 1)}
                disabled={busy}
                onClick={(e) => { if (e.detail === 0) select(i); }}
                onPointerDown={(e) => begin(e, i)}
                onPointerMove={(e) => { if (dragging === i) hover(target(e)); }}
                onPointerUp={(e) => {
                  if (!e.isPrimary) return;
                  const to = target(e);
                  if (to !== null && dragging === i) move(i, to);
                  else if (to === i) select(selected === i ? null : i);
                  cancel();
                }}
                onPointerCancel={cancel}
                onContextMenu={(event) => event.preventDefault()}
                className={
                  "absolute inset-0 touch-none overflow-hidden rounded-[1.125rem] transition select-none " +
                  (over === i || selected === i ? "ring-3 ring-blue ring-offset-2" : "") +
                  (dragging === i ? " scale-95 opacity-65" : "")
                }
              >
                <Photo src={src} name={"Profile photo " + (i + 1)} className="pointer-events-none size-full" />
                {i === 0 && (
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-2 text-xs font-extrabold text-blue">
                    <StarIcon size={16} weight="bold" /> Main photo
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => { select(null); remove(src); }}
                disabled={busy}
                aria-label={"Remove photo " + (i + 1)}
                className="absolute top-0 right-0 grid size-11 place-items-center"
              >
                <span className="grid size-7 place-items-center rounded-full bg-ink/75 text-white">
                  <XIcon size={16} weight="bold" />
                </span>
              </button>
            </div>
          ) : (
            <label
              key={i}
              className={shape + " grid cursor-pointer place-items-center rounded-[1.125rem] border-2 border-dashed border-[#a2beff] bg-ice text-blue transition focus-within:ring-2 focus-within:ring-blue hover:border-blue"}
            >
              <span className="grid justify-items-center gap-2">
                <PlusIcon size={28} weight="bold" />
                {i === 0 && <b className="text-sm">Add photos</b>}
              </span>
              <input
                type="file"
                aria-label="Add a profile photo"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  if (files.length) void add(files);
                }}
                disabled={busy}
              />
            </label>
          );
        })}
      </div>
      {selected !== null && photos[selected] && (
        <div className="mt-3 flex items-center justify-between gap-2 text-sm font-bold text-blue">
          <button aria-label="Move photo earlier" className="grid size-11 place-items-center rounded-full bg-white disabled:opacity-40"
            disabled={busy || selected === 0} onClick={() => move(selected, selected - 1)}><ArrowLeftIcon size={18} /></button>
          <button className="min-h-11" disabled={busy || selected === 0} onClick={() => move(selected, 0)}>
            {selected === 0 ? "Main photo" : "Make main photo"}
          </button>
          <button aria-label="Move photo later" className="grid size-11 place-items-center rounded-full bg-white disabled:opacity-40"
            disabled={busy || selected === photos.length - 1} onClick={() => move(selected, selected + 1)}><ArrowRightIcon size={18} /></button>
        </div>
      )}
      <p className="mt-4 flex items-start gap-3 rounded-2xl bg-ice p-4 text-[13px] leading-relaxed text-navy">
        <ImagesIcon size={23} weight="duotone" className="shrink-0 text-blue" />
        Tap a photo to arrange it, or press and hold to drag. Photos stay on this device until you submit and get public links after approval.
      </p>
    </div>
  );
}
