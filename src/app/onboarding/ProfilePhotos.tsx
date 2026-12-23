"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeftIcon, ArrowRightIcon, CameraIcon, PlusIcon, StarIcon, TrashIcon } from "@phosphor-icons/react";

type Props = {
  photos: string[];
  busy: boolean;
  add: (files: File[]) => void;
  remove: (url: string) => void;
  reorder: (photos: string[]) => void;
};

export function ProfilePhotos({ photos, busy, add, remove, reorder }: Props) {
  const [selected, select] = useState<string | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const press = useRef<number | null>(null);
  const dragging = useRef(false);
  const current = selected && photos.includes(selected) ? selected : photos[0];
  const index = photos.indexOf(current);

  useEffect(() => () => {
    if (press.current !== null) window.clearTimeout(press.current);
  }, []);

  function move(from: number, to: number) {
    if (busy || from < 0 || to < 0 || to >= photos.length || from === to) return;
    const result = photos.slice();
    const [url] = result.splice(from, 1);
    result.splice(to, 0, url);
    select(url);
    reorder(result);
  }

  function startPress(event: PointerEvent<HTMLButtonElement>, i: number) {
    if (busy || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    press.current = window.setTimeout(() => {
      dragging.current = true;
      select(photos[i]);
      setTarget(i);
    }, 300);
  }

  function position(event: PointerEvent<HTMLButtonElement>) {
    const slot = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-photo-index]");
    return slot ? Number(slot.dataset.photoIndex) : null;
  }

  function release() {
    if (press.current !== null) window.clearTimeout(press.current);
    press.current = null;
    dragging.current = false;
    setTarget(null);
  }

  return (
    <section aria-label="Profile photos">
      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: photos.length < 6 ? 6 : 9 }, (_, i) => {
          const url = photos[i];
          const tile = "relative grid min-w-0 place-items-center overflow-hidden rounded-[1.375rem] " +
            (i === 0 ? "col-span-2 row-span-2 " : "aspect-square ");
          return url ? (
            <button
              type="button"
              key={url}
              disabled={busy}
              data-photo-index={i}
              aria-label={i === 0 ? "Main photo" : "Photo " + (i + 1)}
              aria-pressed={url === current}
              className={tile + "touch-none bg-ice select-none " +
                (target === i ? "ring-4 ring-sky" : url === current ? "ring-2 ring-blue ring-offset-2" : "")}
              onContextMenu={(event) => event.preventDefault()}
              onClick={(event) => { if (!event.detail) select(url); }}
              onPointerDown={(event) => startPress(event, i)}
              onPointerMove={(event) => { if (dragging.current && event.isPrimary) setTarget(position(event)); }}
              onPointerUp={(event) => {
                if (!event.isPrimary) return;
                const destination = position(event);
                if (dragging.current && destination !== null) move(i, destination);
                else select(url);
                release();
              }}
              onPointerCancel={release}
              onLostPointerCapture={release}
            >
              <Image alt="" src={url} unoptimized fill draggable={false} className="pointer-events-none object-cover" />
              {i === 0 && (
                <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-blue">
                  <StarIcon weight="fill" size={14} /> Main
                </span>
              )}
            </button>
          ) : (
            <label
              key={i}
              className={tile + "cursor-pointer border-2 border-dashed border-[#b6ceff] bg-ice text-blue transition hover:border-blue focus-within:ring-2 focus-within:ring-blue"}
            >
              <input
                type="file"
                aria-label="Add a profile photo"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="sr-only"
                disabled={busy}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  if (files.length) add(files);
                }}
              />
              {i === 0 ? (
                <span className="flex flex-col items-center gap-3 text-sm font-extrabold">
                  <span className="grid size-14 place-items-center rounded-full bg-linear-to-br from-[#4084ff] via-blue to-[#104ad9] text-white shadow-soft">
                    <CameraIcon size={28} weight="duotone" />
                  </span>
                  Main photo
                </span>
              ) : (
                <span className="grid size-9 place-items-center rounded-full bg-white shadow-soft"><PlusIcon size={20} weight="bold" /></span>
              )}
            </label>
          );
        })}
      </div>
      {current && (
        <div className="mt-4 flex items-center justify-between gap-1 text-blue">
          <button type="button" aria-label="Move photo earlier" className="grid size-11 place-items-center rounded-full bg-ice disabled:opacity-40" disabled={busy || index === 0} onClick={() => move(index, index - 1)}>
            <ArrowLeftIcon weight="bold" size={18} />
          </button>
          <button type="button" aria-label="Move photo later" className="grid size-11 place-items-center rounded-full bg-ice disabled:opacity-40" disabled={busy || index === photos.length - 1} onClick={() => move(index, index + 1)}>
            <ArrowRightIcon weight="bold" size={18} />
          </button>
          <button type="button" disabled={busy || index === 0} onClick={() => move(index, 0)} className="min-h-11 flex-1 rounded-full bg-ice px-2 text-xs font-extrabold disabled:opacity-60">
            {index === 0 ? "Main photo" : "Set as main"}
          </button>
          <button type="button" aria-label="Remove selected photo" disabled={busy} onClick={() => remove(current)} className="grid size-11 place-items-center rounded-full bg-rose-50 text-rose-600">
            <TrashIcon size={19} weight="bold" />
          </button>
        </div>
      )}
      <p className="mt-3 text-[13px] leading-relaxed text-steel" aria-live="polite">
        {photos.length > 1 ? "Hold and drag to reorder, or tap a photo and use the arrows." : "Use a clear photo of just you. Choose JPG, PNG or WebP up to 5 MB."}
      </p>
    </section>
  );
}
