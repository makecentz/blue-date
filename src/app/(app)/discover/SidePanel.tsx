"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  ClockIcon,
  PencilSimpleIcon,
  ChatsCircleIcon,
  HeartIcon,
  EyeIcon,
} from "@phosphor-icons/react";
import { Photo } from "@/components/ui";
import { offClock } from "../preferences";

type Props = {
  progress: { score: number; next?: string };
  contacts: { id: string; name: string; photo?: string }[];
  likes: number;
  views: number;
  available: boolean;
  hidden: boolean;
};
const box = "rounded-3xl border border-line bg-white p-5 shadow-card";
export function SidePanel({ progress, contacts, likes, views, available, hidden }: Props) {
  const [busy, start] = useTransition();
  const [error, setError] = useState(false);
  return (
    <aside className="grid min-w-0 gap-4 @2xl:grid-cols-2 @5xl:grid-cols-1">
      <section className={box + " member-wash"}>
        <div className="flex items-center gap-2 font-extrabold">
          <ClockIcon size={22} className="text-blue" weight="duotone" />
          Off the clock
          {!hidden && (
            <button
              disabled={busy}
              type="button"
              aria-label="Show me as free for four hours"
              role="switch"
              aria-checked={available}
              onClick={() =>
                start(async () => {
                  setError(!(await offClock(!available).catch(() => false)));
                })
              }
              className={
                "ml-auto flex h-6 w-11 shrink-0 items-center rounded-full p-1 " +
                (available ? "justify-end bg-blue" : "bg-steel/40")
              }
            >
              <span className="size-4 rounded-full bg-white" />
            </button>
          )}
        </div>
        <p className="mt-2 text-[13px] leading-5 text-steel">
          {hidden
            ? "Availability is hidden while browsing privately."
            : available
              ? "You’re visible in Off the clock. Turn this off whenever plans change."
              : "Let people know you’re free for the next four hours."}
        </p>
        {error && <p role="alert">Couldn’t update availability.</p>}
        <Link href="/account/edit" className="mt-4 flex items-center gap-2 text-[13px] font-bold text-blue">
          Edit weekly schedule <ArrowUpRightIcon />
        </Link>
      </section>
      <section className={box}>
        <h2 className="font-extrabold">Your profile</h2>
        <div className="mt-4 flex items-center justify-between text-[13px] font-bold">
          <span>Profile completion</span>
          <span className="text-blue">{progress.score}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ice">
          <div style={{ width: progress.score + "%" }} className="h-full rounded-full bg-blue" />
        </div>
        <Link
          href="/account/edit"
          className="mt-3 flex items-center gap-2 text-[13px] font-semibold text-steel hover:text-blue"
        >
          <PencilSimpleIcon size={16} />
          {progress.next || "Edit profile"}
        </Link>
        <div className="mt-5 grid grid-cols-2 border-t border-line pt-4">
          {(
            [
              ["/likes", HeartIcon, likes, "Likes"],
              ["/viewed", EyeIcon, views, "Visitors"],
            ] as const
          ).map(([url, Icon, n, l]) => (
            <Link
              key={url}
              href={url}
              className="flex items-center justify-center gap-2 text-blue last:border-l last:border-line"
            >
              <Icon size={19} weight="duotone" />
              <div className="text-sm font-bold text-ink">
                {n}
                <p className="text-xs font-medium text-steel">{l}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className={box}>
        <div className="flex justify-between">
          <h2 className="font-extrabold">Recent matches</h2>
          <Link aria-label="All messages" href="/matches" className="text-blue">
            <ArrowUpRightIcon size={19} />
          </Link>
        </div>
        {contacts.length ? (
          contacts.map((c) => (
            <Link
              href={"/matches/" + c.id}
              key={c.id}
              className="mt-4 flex items-center gap-3 text-sm font-bold hover:text-blue"
            >
              <Photo src={c.photo} name={c.name} className="size-10 shrink-0 rounded-full" />
              <span className="truncate">{c.name}</span>
              <ChatsCircleIcon size={19} className="ml-auto shrink-0 text-blue" />
            </Link>
          ))
        ) : (
          <p className="mt-2 text-[13px] leading-5 text-steel">
            When you both like each other, you can chat with a Deluxe or VIP membership.
          </p>
        )}
      </section>
    </aside>
  );
}
