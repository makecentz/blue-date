"use client";

import Link from "next/link";
import { ArrowRightIcon, LinkBreakIcon, ShieldCheckIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { AccessCard } from "@/components/auth/AccessFrame";
import s from "@/components/auth/access.module.css";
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
      window.location.replace("/home");
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const Icon = failed ? LinkBreakIcon : ShieldCheckIcon;
  return (
    <AccessCard>
      <span className={s.eyebrow}>
        <Icon size={19} weight="duotone" /> Email verification
      </span>
      <h1 className={s.title}>
        {failed ? <>Request a <span>fresh link</span></> : <>Confirm your <span>sign-in</span></>}
      </h1>
      {failed ? (
        <>
          <p role="alert" className="mt-4 leading-relaxed text-ink/75">
            We couldn’t verify this link. It may have expired or already been used.
          </p>
          <Link
            className={s.primary + " mt-7"}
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
          <Button className={s.primary} disabled={!email || busy} onClick={confirm}>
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
    </AccessCard>
  );
}
