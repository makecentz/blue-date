"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Logo } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export default function ConfirmEmail() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // An explicit click keeps mail scanners from spending a single-use token.
  async function confirm() {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token_hash");
    if (!token) return setFailed(true);
    setBusy(true);
    try {
      const { error } = await createClient().auth.verifyOtp({ token_hash: token, type: "email" });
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
            <p>Continue only if you requested a Blue Date email on this account.</p>
            <Button className="w-full" disabled={busy} onClick={confirm}>
              {busy ? "Verifying..." : "Continue to Blue Date"}
            </Button>
          </>
        )}
      </section>
    </main>
  );
}
