"use client";
import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, CaretLeftIcon, ClockCountdownIcon, EnvelopeOpenIcon, EnvelopeSimpleIcon, QuestionIcon } from "@phosphor-icons/react";
import { requestEmail } from "./actions";
import { ReviewerSignIn } from "./ReviewerSignIn";
import { createClient as createSessionClient } from "@/lib/supabase/client";
import { Button, Logo, inputCls } from "@/components/ui";

const primary = "h-[54px] w-full bg-linear-to-br from-[#4084ff] via-blue to-[#104ad9] text-base! font-extrabold! disabled:bg-none disabled:bg-ice! disabled:text-blue! disabled:opacity-100 disabled:shadow-none";
const title = "text-[2.0625rem] leading-[1.1] font-extrabold tracking-[-.045em] md:text-5xl";
const envelope = "mb-6 grid size-[5.625rem] place-items-center rounded-[1.94rem] bg-linear-to-br from-[#4084ff] via-blue to-[#104ad9] text-white shadow-[0_9px_19px_-7px_#124eff7a]";
const wrap = "flex flex-col max-md:min-h-dvh max-md:pt-[env(safe-area-inset-top)] max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))]";

export function LoginForm({ signup = false, expired = false, next }: { signup?: boolean; expired?: boolean; next: string }) {
  const [resent, setResent] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [betaCode, setBetaCode] = useState(false);
  const [reviewer, setReviewer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeLength, setCodeLength] = useState(0);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);

  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (!resendIn) return;
    const timer = window.setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  function useAnotherEmail() {
    if (busy || verifying) return;
    setSent(false);
    setBetaCode(false);
    setCode("");
    setCodeLength(0);
    setResent(false);
    setResendIn(0);
    setError(null);
  }

  async function verifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || verifying || !codeLength || code.length !== codeLength) return;
    setVerifying(true);
    setError(null);
    try {
      const { data, error } = await createSessionClient().auth.verifyOtp({
        type: "email", email: email.trim().toLowerCase(), token: code,
      });
      if (!error && data.session) {
        window.location.replace(next);
        return;
      }
      setError("That code didn’t work. Use the newest email or request a new one.");
    } catch {
      setError("Couldn’t confirm the code. Check your connection and try again.");
    }
    setVerifying(false);
  }

  async function sendLink(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (busy || verifying || resendIn > 0) return;
    // Autofill and pre-hydration edits can happen before React has seen an input event.
    const address = event ? String(new FormData(event.currentTarget).get("email") ?? "").trim() : email;
    setEmail(address);
    // The local Android preview has public Supabase config, but no mail or admin keys.
    // An unused code from the hosted beta still goes through the normal verifyOtp flow.
    if (process.env.NODE_ENV === "development" &&
        (event?.nativeEvent as SubmitEvent | undefined)?.submitter?.id === "use-beta-code") {
      setError(null);
      setCodeLength(8);
      setBetaCode(true);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await requestEmail(address);
      if (result === "reviewer") {
        setReviewer(true);
        return;
      }
      if (result !== "default") {
        if (typeof result === "string") setError(result);
        else {
          setCode("");
          setCodeLength(result.codeLength);
          setResent(sent);
          setResendIn(60);
          setSent(true);
        }
        return;
      }
      // Email may open in another browser. Only the confirmation page stores the session.
      const sender = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          auth: {
            flowType: "implicit",
            persistSession: false,
            detectSessionInUrl: false,
            autoRefreshToken: false,
          },
        },
      );
      const { error } = await sender.auth.signInWithOtp({
        email: address,
        options: {
          shouldCreateUser: true,
          data: { signup_source: "blue-date" },
          emailRedirectTo: `${location.origin}/auth/confirm`,
        },
      });
      if (error) setError(error.message);
      else {
        setCodeLength(0);
        setResent(sent);
        setResendIn(60);
        setSent(true);
      }
    } catch {
      setError("Could not send the email. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (reviewer) return <ReviewerSignIn email={email} next={next} onBack={() => setReviewer(false)} />;

  if (sent || betaCode) {
    return (
      <section className={wrap}>
        <div className="flex h-[62px] items-center justify-between md:hidden">
          <button
            className="grid size-11 place-items-center rounded-full border border-line"
            onClick={useAnotherEmail}
            disabled={busy || verifying}
            aria-label="Back to email"
          >
            <CaretLeftIcon size={18} weight="bold" />
          </button>
          <Logo />
          <Link href="/support" aria-label="Help" className="grid size-11 place-items-center rounded-full border border-line">
            <QuestionIcon size={20} />
          </Link>
        </div>
        <div className="max-md:pt-[clamp(1rem,6svh,3.125rem)]">
          <span className={envelope}><EnvelopeOpenIcon size={47} weight="duotone" /></span>
          <h1 className={title}>Check your email</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-steel" role="status">
            {betaCode ? (
              <>Request a code in Blue Date Beta for <b className="break-all text-ink">{email}</b>. Enter it here without opening the email link.</>
            ) : (
              <>
                {resent ? "We sent another link to " : "Open the link sent to "}
                <b className="break-all text-ink">{email}</b>.
                {codeLength ? " You can also enter the " + codeLength + "-digit code here. Use just one." : " Choose Continue to Blue Date in the newest email."}
              </>
            )}
          </p>
        </div>
        {codeLength > 0 && (
          <form method="post" className="mt-6 space-y-5" onSubmit={verifyCode}>
            <label className="block text-sm font-bold">
              Email code
              {/* One input keeps Android paste, autofill and screen readers working across all digits. */}
              <span className="group relative mt-2 block">
                <input
                  className="absolute inset-0 z-10 size-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
                  aria-label={codeLength + "-digit email code"}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  required
                  disabled={busy || verifying}
                  value={code}
                  onClick={(event) => event.currentTarget.setSelectionRange(code.length, code.length)}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, "").slice(0, codeLength));
                    setError(null);
                  }}
                />
                <span aria-hidden className="flex gap-1.5">
                  {Array.from({ length: codeLength }, (_, i) => (
                    <span key={i} className={
                      "grid h-[52px] min-w-0 flex-1 place-items-center rounded-xl border border-line text-xl font-bold tabular-nums " +
                      (i === Math.min(code.length, codeLength - 1) ? "group-focus-within:border-blue group-focus-within:ring-1 group-focus-within:ring-blue" : "")
                    }>
                      {code[i] || (i === code.length && <span className="hidden h-5 w-0.5 bg-blue group-focus-within:block" />)}
                    </span>
                  ))}
                </span>
              </span>
            </label>
            <Button className={primary} disabled={busy || verifying || code.length !== codeLength}>
              {verifying ? "Verifying…" : "Continue with code"}
              {!verifying && <ArrowRightIcon size={18} weight="bold" />}
            </Button>
          </form>
        )}
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
        <button
          className="mt-2 min-h-11 w-full text-sm font-extrabold text-blue hover:underline"
          disabled={busy || verifying}
          onClick={useAnotherEmail}
        >
          Use another email
        </button>
        {!betaCode && (
          <div className="mt-10">
            {resendIn > 0 ? (
              <p className="flex items-center gap-3 rounded-2xl bg-ice p-4 text-[13px] font-medium text-navy">
                <ClockCountdownIcon size={23} className="shrink-0 text-blue" weight="duotone" />
                You can request another email in {resendIn} {resendIn === 1 ? "second" : "seconds"}.
              </p>
            ) : (
              <>
                <p className="mb-3 text-center text-sm text-steel">Can’t find it? Check your spam folder.</p>
                <Button variant="outline" className="w-full" disabled={busy || verifying} onClick={() => sendLink()}>
                  {busy ? "Sending…" : "Resend sign-in link"}
                </Button>
              </>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <form method="post" className={wrap} onSubmit={sendLink}>
      <div className="flex h-[67px] items-center justify-between md:hidden">
        <Logo />
        <Link className="grid min-h-11 place-items-center text-sm font-extrabold text-blue" href="/support">Help</Link>
      </div>
      <div className="max-md:pt-[clamp(1.5rem,9svh,4.625rem)]">
        <span className={envelope}><EnvelopeSimpleIcon size={47} weight="duotone" /></span>
        <h1 className={title}>{signup ? "Join Blue Date" : "Welcome back"}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-steel">
          {signup
            ? "Enter your email to start your application. We’ll send a link to confirm it."
            : "Enter your email and we’ll send a sign-in link. You can also use the code if one is included."}
        </p>
        {expired && (
          <p role="alert" className="mt-4 rounded-xl bg-ice px-4 py-3 text-sm font-medium text-navy">
            That link expired. Request a fresh sign-in link below.
          </p>
        )}
        <label className="mt-6 block text-sm font-bold">
          Email address
          <span className="relative mt-2 block">
            <EnvelopeSimpleIcon aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-steel" size={20} />
            <input
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              name="email"
              required
              maxLength={254}
              defaultValue={email}
              disabled={busy}
              placeholder="you@example.com"
              className={inputCls + " h-[52px] pl-12! text-base! font-medium"}
            />
          </span>
        </label>
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
        <Button className={primary + " mt-[18px]"} disabled={busy}>
          {busy ? "Sending…" : "Send sign-in email"}
          {!busy && <ArrowRightIcon size={18} weight="bold" />}
        </Button>
        {process.env.NODE_ENV === "development" && !signup && (
          <button id="use-beta-code" type="submit" className="mt-2 min-h-11 w-full text-sm font-bold text-blue hover:underline" disabled={busy}>
            Use a Blue Date Beta email code
          </button>
        )}
        <p className="mt-5 text-[13px] leading-relaxed text-steel [&_a]:font-bold [&_a]:text-blue [&_a]:hover:underline">
          By continuing, you confirm you’re 18 or older and agree to our <Link href="/terms">Terms</Link> and{" "}
          <Link href="/guidelines">Community Guidelines</Link>. Read our <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </div>
      <div className="mt-auto pt-8 text-center text-sm font-bold text-blue md:mt-5 md:border-t md:border-line md:pt-6">
        {signup ? "Already a member? " : "New to Blue Date? "}
        <Link className="inline-flex min-h-11 items-center font-extrabold hover:underline"
          href={{ pathname: "/login", query: { ...(signup ? {} : { mode: "signup" }), ...(next !== "/home" ? { next } : {}) } }}>
          {signup ? "Sign in" : "Join free"}
        </Link>
      </div>
    </form>
  );
}
