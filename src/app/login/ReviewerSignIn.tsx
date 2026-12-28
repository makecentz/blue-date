"use client";
import { useState } from "react";
import { Button, Logo, inputCls } from "@/components/ui";
import { signInReviewer } from "./actions";

/** Shown only after the configured app store review email is entered. */
export function ReviewerSignIn({ email, next, onBack }: { email: string; next: string; onBack: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    setBusy(true);
    setError(null);
    try {
      if (await signInReviewer(email, password)) {
        window.location.replace(next);
        return;
      }
      setError("Those details didn’t work. Check the password and try again.");
    } catch {
      setError("Couldn’t sign in. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <form method="post" onSubmit={submit} className="max-md:pt-6">
      <div className="mb-10 md:hidden"><Logo /></div>
      <h1 className="text-[2.0625rem] leading-[1.1] font-extrabold tracking-[-.045em] md:text-5xl">App review sign-in</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-steel">
        Enter the password provided for <b className="break-all text-ink">{email}</b>. No email code is needed.
      </p>
      <label className="mt-6 block text-sm font-bold">
        Password
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          maxLength={200}
          disabled={busy}
          className={inputCls + " mt-2 h-[52px] text-base! font-medium"}
        />
      </label>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
      <Button className="mt-[18px] h-[54px] w-full text-base! font-extrabold!" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </Button>
      <button type="button" className="mt-2 min-h-11 w-full text-sm font-extrabold text-blue hover:underline" disabled={busy} onClick={onBack}>
        Use another email
      </button>
    </form>
  );
}
