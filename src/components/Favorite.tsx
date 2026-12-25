"use client";
import { BookmarkSimpleIcon } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { bookmark } from "@/app/(app)/preferences";

export function Favorite({ id, initial, onRemove }: { id: string; initial: boolean; onRemove?: () => void }) {
  const [active, setActive] = useState(initial);
  const [failed, setFailed] = useState(false);
  const [busy, start] = useTransition();
  const label = active ? "Remove from favorites" : "Add to favorites";
  return (
    <button
      type="button"
      className="relative grid size-10 shrink-0 place-items-center rounded-full border border-line bg-white text-blue shadow-soft hover:bg-ice"
      aria-pressed={active}
      title={label}
      aria-label={label}
      disabled={busy}
      onClick={() =>
        start(async () => {
          const ok = await bookmark(id, !active).catch(() => false);
          setFailed(!ok);
          if (ok) {
            setActive(!active);
            if (active) onRemove?.();
          }
        })
      }
    >
      <BookmarkSimpleIcon size={20} weight={active ? "fill" : "bold"} />
      {failed && (
        <span role="alert" className="absolute top-11 right-0 w-32 rounded-lg bg-white p-2 text-xs text-red-700">
          Couldn’t save. Try again.
        </span>
      )}
    </button>
  );
}
