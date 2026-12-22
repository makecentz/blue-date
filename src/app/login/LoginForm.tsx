"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, inputCls } from "@/components/ui";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);


  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        data: { signup_source: "blue-date" },
        emailRedirectTo: `${location.origin}/auth/callback`,
      },
    });
    setBusy(false);
    if (error) return setError(error.message);
    setStep("code");
    setCode("");
  }

  async function verify(token: string) {
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    setBusy(false);
    if (error) return setError("That code didn't work. Check it and try again.");
    router.replace(next);
    router.refresh();
  }

  if (step === "code")
    return (
      <form className="pop-in" onSubmit={(event) => {
        event.preventDefault();
        if (!busy) verify(code);
      }}>
        <h1 className="text-2xl font-extrabold">Check your email</h1>
        <p className="mt-2 text-sm text-steel">
          Open the sign-in link in this browser or enter the code sent to <b>{email}</b>.
        </p>
        <input required value={code} inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]{6,10}" maxLength={10} aria-label="Email code" placeholder="Email code"
          onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
          className={`${inputCls} mt-5`} />
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        <Button className="mt-6 w-full" disabled={busy || code.length < 6}>
          {busy ? "Checking…" : "Continue"}
        </Button>
        <button type="button" disabled={busy} onClick={() => sendCode()} className="mt-4 w-full text-sm font-semibold text-blue">
          Resend email
        </button>
      </form>
    );

  return (
    <form onSubmit={sendCode}>
      <h1 className="text-2xl font-extrabold">Let&apos;s meet new people around you</h1>
      <p className="mt-2 text-sm text-steel">Sign in or apply with your email. No password needed.</p>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className={`${inputCls} mt-6`}
        autoComplete="email"
      />
      {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
      <Button className="mt-4 w-full" disabled={busy}>
        {busy ? "Sending…" : "Send sign-in email"}
      </Button>
      <p className="mt-4 text-center text-xs text-steel">By continuing you agree to our Terms and confirm you are 18 or older.</p>
    </form>
  );
}
