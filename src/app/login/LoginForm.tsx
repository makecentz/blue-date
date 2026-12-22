"use client";
import { createClient } from "@supabase/supabase-js";
import { useState } from "react";
import { requestEmail } from "./actions";
import { Button, inputCls } from "@/components/ui";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendLink(event?: React.FormEvent) {
    event?.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await requestEmail(email);
      if (result !== "default") {
        if (result) setError(result);
        else setSent(true);
        return;
      }
      // Email may open in another browser. Only the confirmation page stores the session.
      const sender = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { flowType: "implicit", persistSession: false, detectSessionInUrl: false, autoRefreshToken: false } },
      );
      const { error } = await sender.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          data: { signup_source: "blue-date" },
          emailRedirectTo: `${location.origin}/auth/confirm`,
        },
      });
      if (error) setError(error.message);
      else setSent(true);
    } catch {
      setError("Could not send the email. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) return (
    <div className="pop-in space-y-4">
      <h1 className="text-2xl font-extrabold">Check your email</h1>
      <p className="text-sm text-steel" role="status">
        Open the latest email sent to <b className="break-all">{email}</b> and tap the verification link to continue.
      </p>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <Button className="w-full" disabled={busy} onClick={() => sendLink()}>
        {busy ? "Sending…" : "Resend sign-in link"}
      </Button>
      <button className="w-full text-sm font-bold text-blue" disabled={busy}
        onClick={() => { setSent(false); setError(null); }}>Use another email</button>
    </div>
  );

  return (
    <form onSubmit={sendLink}>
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
        {busy ? "Sending…" : "Send sign-in link"}
      </Button>
      <p className="mt-4 text-center text-xs text-steel">By continuing you agree to our Terms and confirm you are 18 or older.</p>
    </form>
  );
}
