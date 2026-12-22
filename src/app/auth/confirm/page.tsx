"use client";

import Link from "next/link";
import { ArrowRightIcon, LinkBreakIcon, ShieldCheckIcon } from "@phosphor-icons/react";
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
    createClient()
      .auth.getUser(access_token)
      .then(({ data, error }) => {
        if (error || !data.user?.email) setFailed(true);
        else setEmail(data.user.email);
      })
      .catch(() => setFailed(true));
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

  const Icon = failed ? LinkBreakIcon : ShieldCheckIcon;
  return (
    <main className="flex min-h-dvh flex-col bg-mist">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-6 sm:px-8 lg:px-12">
        <Logo />
        <Link className="text-sm font-bold text-blue hover:underline" href="/support">
          Need help?
        </Link>
      </div>
      <div className="grid flex-1 place-items-center px-4 pt-5 pb-20">
        <section className="w-full max-w-lg rounded-[2rem] border border-line bg-white p-6 shadow-soft sm:p-10">
          <span className="mb-6 grid size-16 place-items-center rounded-2xl bg-ice text-blue">
            <Icon size={34} weight="duotone" />
          </span>
          <h1 className="text-3xl font-extrabold leading-tight tracking-[-.045em] sm:text-4xl">
            {failed ? "Request a fresh link" : "Confirm your sign-in"}
          </h1>
          {failed ? (
            <>
              <p role="alert" className="mt-4 leading-relaxed text-ink/75">
                We couldn’t verify this link. It may have expired or already been used.
              </p>
              <Link
                className="mt-7 inline-flex min-h-12 items-center gap-3 rounded-full bg-blue px-6 font-bold text-white hover:bg-blue-600"
                href="/login"
              >
                Request a new email <ArrowRightIcon />
              </Link>
            </>
          ) : (
            <>
              <div role="status" className="my-6 leading-relaxed text-ink/75">
                {email ? (
                  <p>
                    You’re signing in as <strong className="block break-all text-ink">{email}</strong>
                  </p>
                ) : (
                  "Checking your link…"
                )}
              </div>
              <Button className="h-14 w-full" disabled={!email || busy} onClick={confirm}>
                {busy ? "Verifying…" : "Continue to Blue Date"} <ArrowRightIcon size={18} weight="bold" />
              </Button>
              <Link
                className="mt-3 flex min-h-11 items-center justify-center text-sm font-bold text-blue hover:underline"
                href="/login"
              >
                Use another email
              </Link>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
