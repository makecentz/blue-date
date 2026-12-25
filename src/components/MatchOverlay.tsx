"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChatCircleDotsIcon, HeartIcon, SparkleIcon, XIcon } from "@phosphor-icons/react";
import { tellIPhone } from "@/lib/iphone";
import { createClient } from "@/lib/supabase/client";
import { Photo, btn } from "./ui";

export function MatchOverlay({
  me,
  them,
  onClose,
  demo = false,
}: {
  demo?: boolean;
  me: { name: string; photo?: string };
  them: { id?: string; name: string; photo?: string; shared?: string };
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    tellIPhone({ type: "haptic", style: "success" });
    return () => modal.close();
  }, []);

  async function openChat() {
    if (demo || opening || !them.id) return;
    setOpening(true);
    try {
      // Use only a conversation visible to this member. The like RPC returns a boolean, not a thread ID.
      const { data } = await createClient()
        .rpc("blue_date_inbox")
        .select("match_id")
        .eq("partner", them.id)
        .maybeSingle<{ match_id: string }>();
      if (!dialog.current?.open) return;
      if (!data?.match_id) throw new Error("No visible thread");
      router.push("/matches/" + data.match_id);
    } catch {
      setFailed(true);
      setOpening(false);
    }
  }

  const action = btn.white + " relative mt-10 w-full !bg-[#fff] !text-[#1551de]";
  return (
    <dialog
      ref={dialog}
      aria-labelledby="match-heading"
      aria-describedby="match-detail"
      onCancel={onClose}
      className="m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-md max-sm:h-dvh max-sm:max-h-dvh max-sm:w-screen max-sm:max-w-none max-sm:rounded-none overflow-x-hidden overflow-y-auto overscroll-contain rounded-[32px] bg-[#092574] text-white shadow-2xl backdrop:bg-[#021234]/65 backdrop:backdrop-blur-sm"
    >
      <div className="relative flex min-h-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_32%,#428bff,#154bef_44%,#061e72_85%,#031547)] px-6 pt-[max(4rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-center">
        <button
          type="button"
          aria-label="Close match"
          className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full bg-white/15"
          onClick={onClose}
        >
          <XIcon size={19} weight="bold" />
        </button>
        <p className="text-xs font-extrabold tracking-[.18em] text-[#cce5ff] uppercase">
          {demo ? "Practice match" : "You both liked each other"}
        </p>
        <h2 id="match-heading" className="relative mt-3 text-[clamp(2rem,11vw,3rem)] font-extrabold tracking-[-.055em]">It’s a match!</h2>
        <div className="pop-in relative mx-auto my-12 aspect-[8/5] w-full max-w-[320px]">
          <div aria-hidden className="absolute top-1/2 left-1/2 aspect-square w-[116%] -translate-1/2 rounded-full border border-white/15" />
          <div aria-hidden className="absolute top-1/2 left-1/2 aspect-square w-[145%] -translate-1/2 rounded-full border border-white/10" />
          <SparkleIcon aria-hidden size={24} weight="fill" className="absolute -top-7 left-0 text-white" />
          <SparkleIcon aria-hidden size={15} weight="fill" className="absolute top-0 left-1/2 text-[#c7eeff]" />
          <SparkleIcon aria-hidden size={19} weight="fill" className="absolute right-0 -bottom-5 text-[#c7eeff]" />
          <Photo src={me.photo} name={me.name} className="absolute! top-0 left-[4%] h-full w-[48%] -rotate-[10deg] rounded-3xl border-4 border-white shadow-xl" />
          <Photo src={them.photo} name={them.name} className="absolute! top-0 right-[4%] h-full w-[48%] rotate-[10deg] rounded-3xl border-4 border-white shadow-xl" />
          <span className="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full bg-[#fff] text-[#215aff] shadow-xl ring-8 ring-white/25">
            <HeartIcon size={30} weight="fill" />
          </span>
        </div>
        <p className="relative text-2xl font-extrabold tracking-tight [overflow-wrap:anywhere]">{me.name} &amp; {them.name}</p>
        <p id="match-detail" className="relative mt-3 text-sm leading-6 text-white/90 [overflow-wrap:anywhere]">
          {demo ? (
            <>Simulated match with <strong>{them.name}</strong>.<br />Nothing was sent or saved.</>
          ) : (
            <>{them.shared ? "You’re both free on " + them.shared.toLowerCase() + "." : "You both liked each other."}<br />Chat opens when you both have Deluxe or VIP.</>
          )}
        </p>
        {failed && <p role="alert" className="mt-3 text-sm">Couldn’t open the conversation. Check your inbox.</p>}
        {demo ? (
          <button type="button" onClick={onClose} className={action}>Keep practicing</button>
        ) : them.id && !failed ? (
          <button type="button" disabled={opening} onClick={openChat} className={action}>
            <ChatCircleDotsIcon size={22} weight="fill" />
            {opening ? "Opening chat…" : "Open chat"}
          </button>
        ) : (
          <Link href="/matches" className={action}>Open messages</Link>
        )}
        {!demo && (
          <button type="button" onClick={onClose} className="mt-2 min-h-12 w-full text-sm font-bold text-white hover:underline">
            Keep swiping
          </button>
        )}
      </div>
    </dialog>
  );
}
