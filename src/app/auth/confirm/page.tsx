"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, Logo } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export default function ConfirmEmail() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const tokens = useRef<{ access_token: string; refresh_token: string } | null>(null);
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (tokens.current) return;
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    window.history.replaceState(null, "", window.location.pathname);
    const access_token = fragment.get("access_token");
    const refresh_token = fragment.get("refresh_token");
    if (!access_token || !refresh_token) {
      window.location.replace("/login?expired=1");
      return;
    }
    tokens.current = { access_token, refresh_token };
    createClient().auth.getUser(access_token).then(({ data, error }) => {
      if (error || !data.user?.email) setFailed(true);
      else setEmail(data.user.email);
    }).catch(() => setFailed(true));
  }, []);

  async function confirm() {
    if (!email || !tokens.current || busy) return;
    setBusy(true);
    try {
      const { error } = await createClient().auth.setSession(tokens.current);
      if (error) return setFailed(true);
      window.location.replace("/discover");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="bg-blue-gradient grid min-h-dvh place-items-center p-5">
      <section className="w-full max-w-sm space-y-5 rounded-3xl bg-white p-7 shadow-card">
        <Logo />
        <h1 className="text-2xl font-extrabold">Confirm your sign-in</h1>
        {failed ? (
          <>
            <p role="alert">This link could not be verified. It may have expired or already been used.</p>
            <Link className="block font-bold text-blue" href="/login">Request a new email</Link>
          </>
        ) : (
          <>
            <p className="break-all">{email ? `Sign in as ${email}?` : "Checking your link…"}</p>
            <Button className="w-full" disabled={!email || busy} onClick={confirm}>
              {busy ? "Verifying..." : "Continue to Blue Date"}
            </Button>
          </>
        )}
      </section>
    </main>
  );
}
