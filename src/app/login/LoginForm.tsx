"use client";
import { createClient } from "@supabase/supabase-js";
import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, EnvelopeOpenIcon, EnvelopeSimpleIcon } from "@phosphor-icons/react";
import { requestEmail } from "./actions";
import { createClient as createSessionClient } from "@/lib/supabase/client";
import { Button, inputCls } from "@/components/ui";

export function LoginForm({ signup = false, expired = false }: { signup?: boolean; expired?: boolean }) {
  const [resent, setResent] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [codeLength, setCodeLength] = useState(0);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);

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
        window.location.replace("/discover");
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
    if (busy || verifying) return;
    // Autofill and pre-hydration edits can happen before React has seen an input event.
    const address = event ? String(new FormData(event.currentTarget).get("email") ?? "").trim() : email;
    setEmail(address);
    setBusy(true);
    setError(null);
    try {
      const result = await requestEmail(address);
      if (result !== "default") {
        if (typeof result === "string") setError(result);
        else {
          setCode("");
          setCodeLength(result.codeLength);
          setResent(sent);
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
        setSent(true);
      }
    } catch {
      setError("Could not send the email. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <section className="space-y-5">
        <span className="grid size-16 place-items-center rounded-2xl bg-ice text-blue">
          <EnvelopeOpenIcon size={34} weight="duotone" />
        </span>
        <h1 className="text-4xl font-extrabold tracking-[-.045em]">Check your email</h1>
        <p className="leading-relaxed text-ink/75" role="status">
          {resent ? "We sent another link to " : "We sent a sign-in link to "}
          <b className="break-all text-ink">{email.trim()}</b>.{" "}
          {codeLength ? "Enter the code here or open the link in the email. Use just one." : "Choose Continue to Blue Date in the newest email."}
        </p>
        {codeLength > 0 && (
          <form method="post" className="space-y-3" onSubmit={verifyCode}>
            <label className="block text-sm font-bold">
              {codeLength}-digit email code
              <input
                className={inputCls + " mt-2 h-14 text-center text-xl! font-bold tracking-[.17em]"}
                autoComplete="one-time-code"
                inputMode="numeric"
                required
                disabled={busy || verifying}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, codeLength))}
              />
            </label>
            <Button className="h-12 w-full" disabled={busy || verifying || code.length !== codeLength}>
              {verifying ? "Verifying…" : "Continue with code"}
            </Button>
          </form>
        )}
        <p className="text-sm leading-relaxed text-ink/70">
          Can’t find it? Check your spam folder or wait a minute before requesting a new link.
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <Button className={codeLength ? "w-full bg-ice! text-blue!" : "w-full"} disabled={busy || verifying} onClick={() => sendLink()}>
          {busy ? "Sending…" : "Resend sign-in link"}
        </Button>
        <button
          className="min-h-11 w-full text-sm font-bold text-blue hover:underline"
          disabled={busy || verifying}
          onClick={() => {
            setSent(false);
            setCode("");
            setCodeLength(0);
            setResent(false);
            setError(null);
          }}
        >
          Use another email
        </button>
      </section>
    );

  return (
    <form method="post" onSubmit={sendLink}>
      <p className="mb-4 text-xs font-extrabold tracking-[.16em] text-blue uppercase">
        {signup ? "Free membership" : "Member sign-in"}
      </p>
      <h1 className="text-[clamp(2.2rem,4vw,3.15rem)] font-extrabold leading-[1.08] tracking-[-.055em]">
        {signup ? "Join Blue Date" : "Welcome back"}
      </h1>
      <p className="mt-4 leading-relaxed text-ink/75">
        {signup
          ? "Enter your email to start your application. We’ll send a link to confirm it."
          : "We’ll email you a sign-in link. Just open the link to continue, no password needed."}
      </p>
      {expired && (
        <p role="alert" className="mt-4 rounded-xl bg-ice px-4 py-3 text-sm font-medium text-navy">
          That link expired. Request a fresh sign-in link below.
        </p>
      )}
      <label className="mt-7 block text-sm font-bold">
        Email address
        <span className="relative mt-2 block">
          <EnvelopeSimpleIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-steel"
            size={20}
          />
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
            className={inputCls + " h-14 pl-12! text-base! font-medium"}
          />
        </span>
      </label>
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
      <Button className="mt-4 h-14 w-full" disabled={busy}>
        {busy ? "Sending…" : "Send sign-in link"}
        {!busy && <ArrowRightIcon size={18} weight="bold" />}
      </Button>
      <p className="mt-5 text-xs leading-relaxed text-ink/70 [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2">
        By continuing, you confirm you are 18 or older and agree to the <Link href="/terms">Terms</Link> and{" "}
        <Link href="/guidelines">Community Guidelines</Link>. Read our <Link href="/privacy">Privacy Policy</Link>.
      </p>
      <div className="mt-7 border-t border-line pt-6 text-sm">
        {signup ? "Already a member? " : "New to Blue Date? "}
        <Link className="font-bold text-blue hover:underline" href={signup ? "/login" : "/login?mode=signup"}>
          {signup ? "Sign in" : "Join free"}
        </Link>
      </div>
    </form>
  );
}
