"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, inputCls } from "@/components/ui";

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true, emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    setBusy(false);
    if (error) return setError(error.message);
    setStep("code");
    setTimeout(() => boxes.current[0]?.focus(), 50);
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

  function onBox(i: number, value: string) {
    const digits = value.replace(/\D/g, "");
    if (digits.length > 1) {
      const filled = digits.slice(0, 6).split("");
      const nextCode = [...code];
      filled.forEach((d, j) => (nextCode[j] = d));
      setCode(nextCode);
      if (filled.length === 6) verify(filled.join(""));
      return;
    }
    const nextCode = [...code];
    nextCode[i] = digits;
    setCode(nextCode);
    if (digits && i < 5) boxes.current[i + 1]?.focus();
    if (nextCode.every(Boolean)) verify(nextCode.join(""));
  }

  if (step === "code")
    return (
      <div className="pop-in">
        <h1 className="text-2xl font-extrabold">Enter your code</h1>
        <p className="mt-2 text-sm text-steel">
          We sent a 6-digit code to <b className="text-ink">{email}</b>.
        </p>
        <div className="mt-6 flex justify-between gap-2">
          {code.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                boxes.current[i] = el;
              }}
              value={d}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Digit ${i + 1}`}
              onChange={(e) => onBox(i, e.target.value)}
              onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && boxes.current[i - 1]?.focus()}
              className="size-12 rounded-2xl border-2 border-line bg-white text-center text-xl font-extrabold outline-none focus:border-blue focus:ring-4 focus:ring-blue/15 sm:size-14"
            />
          ))}
        </div>
        {error && <p className="mt-4 text-sm font-semibold text-red-600">{error}</p>}
        <Button className="mt-6 w-full" disabled={busy || code.some((d) => !d)} onClick={() => verify(code.join(""))}>
          {busy ? "Checking…" : "Continue"}
        </Button>
        <button onClick={() => sendCode()} className="mt-4 w-full text-sm font-semibold text-blue">
          Resend code
        </button>
      </div>
    );

  return (
    <form onSubmit={sendCode}>
      <h1 className="text-2xl font-extrabold">Let&apos;s meet new people around you</h1>
      <p className="mt-2 text-sm text-steel">Sign in or apply with your email. We&apos;ll send you a code, no password needed.</p>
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
        {busy ? "Sending…" : "Send my code"}
      </Button>
      <p className="mt-4 text-center text-xs text-steel">By continuing you agree to our Terms and confirm you are 18 or older.</p>
    </form>
  );
}
