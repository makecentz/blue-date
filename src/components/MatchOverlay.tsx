"use client";
import Link from "next/link";
import { HeartIcon, Photo, btn } from "./ui";

export function MatchOverlay({
  me,
  them,
  onClose,
}: {
  me: { name: string; photo?: string };
  them: { name: string; photo?: string };
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-5 backdrop-blur-sm" role="dialog" aria-modal>
      <div className="pop-in max-h-full w-full max-w-sm overflow-x-hidden overflow-y-auto overscroll-contain rounded-[2rem] bg-white p-7 text-center shadow-card">
        <div className="relative mx-auto h-44 w-full max-w-64">
          <span className="ring-pulse absolute inset-6 rounded-full border-2 border-blue/30" />
          <span className="ring-pulse-delay absolute inset-6 rounded-full border-2 border-blue/30" />
          <Photo src={me.photo} name={me.name} className="absolute top-4 left-4 size-32 -rotate-6 rounded-full ring-4 ring-white shadow-card" />
          <Photo src={them.photo} name={them.name} className="absolute top-4 right-4 size-32 rotate-6 rounded-full ring-4 ring-white shadow-card" />
          <span className="absolute bottom-0 left-1/2 grid size-12 -translate-x-1/2 place-items-center rounded-full bg-blue text-white shadow-card">
            <HeartIcon className="size-6" />
          </span>
        </div>
        <h2 className="mt-5 text-2xl font-extrabold text-blue">It&apos;s a match!</h2>
        <p className="mt-1 text-sm text-steel">You and {them.name} liked each other.</p>
        <Link href="/matches" className={`${btn.primary} mt-6 w-full`}>Send a message</Link>
        <button onClick={onClose} className={`${btn.outline} mt-3 w-full`}>Keep browsing</button>
      </div>
    </div>
  );
}
