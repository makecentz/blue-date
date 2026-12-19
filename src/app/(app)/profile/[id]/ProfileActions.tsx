"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button, CoinIcon, HeartIcon, StarIcon, XIcon, inputCls } from "@/components/ui";
import { MatchOverlay } from "@/components/MatchOverlay";
import { directHelloAction, likeAction, recordViewAction, reportAction } from "../../actions";

export function ProfileActions({
  id,
  name,
  photo,
  me,
  matchId,
}: {
  id: string;
  name: string;
  photo?: string;
  me: { name: string; photo?: string };
  matchId: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "hello" | "report">(null);
  const [hello, setHello] = useState("");
  const [reason, setReason] = useState("scam");
  const [details, setDetails] = useState("");
  const [matched, setMatched] = useState(false);

  useEffect(() => {
    recordViewAction(id);
  }, [id]);

  const like = (kind: "like" | "super" | "pass") =>
    start(async () => {
      const res = await likeAction(id, kind);
      if (!res.ok) return setMsg(res.error);
      if (res.data) return setMatched(true);
      router.push("/discover");
    });

  return (
    <>
      {matchId ? (
        <Button className="w-full" onClick={() => router.push(`/matches/${matchId}`)}>Open chat</Button>
      ) : (
        <div className="flex items-center justify-center gap-4">
          <button aria-label="Pass" onClick={() => like("pass")} className="grid size-14 place-items-center rounded-full bg-white text-steel shadow-card active:scale-90"><XIcon /></button>
          <button aria-label="Super like" onClick={() => like("super")} className="grid size-12 place-items-center rounded-full bg-white text-blue shadow-card active:scale-90"><StarIcon className="size-5" /></button>
          <button aria-label="Like" onClick={() => like("like")} className="bg-blue-gradient grid size-16 place-items-center rounded-full text-white shadow-card active:scale-90"><HeartIcon className="size-7" /></button>
          <button onClick={() => setSheet("hello")} className="flex items-center gap-1.5 rounded-full bg-white px-4 py-3 text-sm font-bold text-navy shadow-card active:scale-95">
            Direct Hello <CoinIcon className="size-4" />2
          </button>
        </div>
      )}
      {msg && <p className="mt-3 text-center text-sm font-semibold text-red-600">{msg}</p>}
      <button onClick={() => setSheet("report")} className="mt-6 w-full text-center text-sm font-semibold text-steel hover:text-red-600">
        Report or block {name}
      </button>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end bg-ink/50 backdrop-blur-sm" onClick={() => setSheet(null)}>
          <div className="pop-in mx-auto w-full max-w-md rounded-t-[2rem] bg-white p-6 pb-10" onClick={(e) => e.stopPropagation()}>
            {sheet === "hello" ? (
              <>
                <h3 className="text-lg font-extrabold">Say hello to {name}</h3>
                <p className="mt-1 text-sm text-steel">Message them before you match. Costs 2 coins, and they can reply for free.</p>
                <textarea className={`${inputCls} mt-4 min-h-24`} maxLength={500} value={hello} onChange={(e) => setHello(e.target.value)} placeholder="Hey! I saw you're an electrician too…" />
                <Button
                  className="mt-4 w-full"
                  disabled={pending || !hello.trim()}
                  onClick={() =>
                    start(async () => {
                      const res = await directHelloAction(id, hello);
                      if (!res.ok) return setMsg(res.error);
                      router.push(`/matches/${res.data}`);
                    })
                  }
                >
                  Send for 2 coins
                </Button>
              </>
            ) : (
              <>
                <h3 className="text-lg font-extrabold">Report {name}</h3>
                <p className="mt-1 text-sm text-steel">Reports are private. We&apos;ll also block them for you.</p>
                <select className={`${inputCls} mt-4`} value={reason} onChange={(e) => setReason(e.target.value)}>
                  <option value="scam">Scam or asking for money</option>
                  <option value="fake">Fake profile or photos</option>
                  <option value="harassment">Harassment</option>
                  <option value="inappropriate">Inappropriate content</option>
                  <option value="underage">May be under 18</option>
                  <option value="other">Something else</option>
                </select>
                <textarea className={`${inputCls} mt-3 min-h-20`} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Tell us what happened (optional)" />
                <Button
                  className="mt-4 w-full !bg-red-600"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const res = await reportAction(id, reason, details);
                      if (!res.ok) return setMsg(res.error);
                      router.push("/discover");
                    })
                  }
                >
                  Report and block
                </Button>
              </>
            )}
          </div>
        </div>
      )}
      {matched && <MatchOverlay me={me} them={{ name, photo }} onClose={() => router.push("/discover")} />}
    </>
  );
}
