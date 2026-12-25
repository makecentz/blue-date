"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button, CoinIcon, HeartIcon, StarIcon, XIcon, inputCls } from "@/components/ui";
import { useInterest } from "./Interest";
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
  const interest = useInterest();
  const sending = interest.busy;
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [sheet, setSheet] = useState<null | "hello" | "report">(null);
  const [hello, setHello] = useState("");
  const [reason, setReason] = useState("scam");
  const [details, setDetails] = useState("");

  useEffect(() => {
    recordViewAction(id);
  }, [id]);

  const like = (kind: "like" | "super" | "pass") => {
    if (kind === "super" && !window.confirm("Send a Super Like for 1 coin?")) return;
    if (!interest.begin(kind === "pass" ? "pass" : "like")) return;
    setMsg(null);
    start(async () => {
      try {
        const res = await likeAction(id, kind);
        interest.finish(res.ok, res.ok && res.data === true);
        if (!res.ok) return setMsg(res.error);
        if (kind !== "pass" && res.data === true) return;
        router.push("/discover");
      } catch {
        interest.finish(false);
        setMsg("Couldn’t confirm your choice. Refresh to check before trying again.");
      }
    });
  };

  return (
    <>
      {matchId ? (
        <Button className="w-full" onClick={() => router.push(`/matches/${matchId}`)}>
          Open chat
        </Button>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {interest.liked ? (
            <p role="status" className="font-bold text-blue">
              Like sent
            </p>
          ) : (
            <>
              <button
                disabled={pending || sending}
                aria-label="Pass"
                onClick={() => like("pass")}
                className="grid size-14 place-items-center rounded-full bg-white text-rose-500 shadow-card active:scale-90"
              >
                <XIcon />
              </button>
              <button
                disabled={pending || sending}
                title="Super like for 1 coin"
                aria-label="Super like for 1 coin"
                onClick={() => like("super")}
                className="grid size-12 place-items-center rounded-full bg-white text-blue shadow-card active:scale-90"
              >
                <StarIcon className="size-5" />
              </button>
              <button
                disabled={pending || sending}
                aria-label="Like"
                onClick={() => like("like")}
                className="bg-blue-gradient grid size-16 place-items-center rounded-full text-white shadow-card active:scale-90"
              >
                <HeartIcon className="size-7" />
              </button>
            </>
          )}
          <button
            disabled={pending || sending}
            onClick={() => {
              setMsg(null);
              setSheet("hello");
            }}
            className="flex items-center gap-1.5 rounded-full bg-white px-4 py-3 text-sm font-bold text-navy shadow-card active:scale-95"
          >
            Direct Hello <CoinIcon className="size-4" />2
          </button>
        </div>
      )}
      {msg && !sheet && <p className="mt-3 text-center text-sm font-semibold text-red-600">{msg}</p>}
      <button
        onClick={() => {
          setMsg(null);
          setSheet("report");
        }}
        className="mt-4 w-full text-center text-sm font-semibold text-steel hover:text-red-600"
      >
        Report or block {name}
      </button>

      {sheet && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center bg-ink/50 backdrop-blur-sm"
          onClick={() => setSheet(null)}
        >
          <div
            className="pop-in mx-auto max-h-[calc(100dvh-env(safe-area-inset-top))] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-[2rem] bg-white p-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSheet(null)}
              className="float-right text-sm font-bold text-blue"
            >
              Close
            </button>
            {sheet === "hello" ? (
              <>
                <h3 className="text-lg font-extrabold">Say hello to {name}</h3>
                <p className="mt-1 text-sm text-steel">
                  Send one message before you match for 2 coins. To keep chatting, you’ll both need Deluxe or VIP.
                </p>
                <textarea
                  className={`${inputCls} mt-4 min-h-24`}
                  maxLength={500}
                  value={hello}
                  onChange={(e) => setHello(e.target.value)}
                  placeholder="What caught your eye?"
                />
                <Button
                  className="mt-4 w-full"
                  disabled={pending || sending || !hello.trim()}
                  onClick={() => {
                    if (!interest.begin("hello")) return;
                    setMsg(null);
                    start(async () => {
                      try {
                        const res = await directHelloAction(id, hello);
                        interest.finish(res.ok);
                        if (!res.ok) return setMsg(res.error);
                        if (!res.data) {
                          router.push("/matches");
                          return;
                        }
                        router.push(`/matches/${res.data}`);
                      } catch {
                        interest.finish(false);
                        setMsg("Couldn’t confirm delivery. Check your messages before sending again.");
                      }
                    });
                  }}
                >
                  {pending || sending ? "Opening chat…" : "Send for 2 coins"}
                </Button>
                {msg && (
                  <p role="alert" className="mt-3 text-sm font-semibold text-red-600">
                    {msg}
                  </p>
                )}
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
                <textarea
                  className={`${inputCls} mt-3 min-h-20`}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Tell us what happened (optional)"
                />
                <Button
                  className="mt-4 w-full !bg-red-600"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const res = await reportAction(id, reason, details);
                      if (!res.ok) {
                        setSheet(null);
                        return setMsg(res.error);
                      }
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
      {interest.matched && <MatchOverlay me={me} them={{ id, name, photo }} onClose={() => router.push("/discover")} />}
    </>
  );
}
