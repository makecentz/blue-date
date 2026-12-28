import Link from "next/link";
import Image from "next/image";
import { QuestionIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui";
import glassHeart from "@/components/home/glass-heart.png";
import s from "./access.module.css";

/** Public entry and application pages share this lightweight navigation. */
export function AccessFrame({ children, signOut = false, busy = false }: {
  children: ReactNode;
  signOut?: boolean;
  busy?: boolean;
}) {
  return (
    <div className={s.page}>
      <header className={s.header}>
        <Logo />
        <Link className={s.help} href="/support" aria-label="Need help?">
          <QuestionIcon size={21} weight="duotone" />
          <span>Need help?</span>
        </Link>
        {signOut && (
          <form method="post" action="/auth/signout">
            <button disabled={busy} className="min-h-11 rounded-full bg-ice disabled:opacity-50 px-4 text-sm font-bold text-blue hover:bg-blue hover:text-white sm:px-6">
              Sign out
            </button>
          </form>
        )}
      </header>
      {children}
    </div>
  );
}

export function AccessCard({ children }: { children: ReactNode }) {
  return (
    <AccessFrame>
      <main className={s.center}>
        <div className={s.panel}>
          <Image loading="eager" src={glassHeart} className={s.corner} alt="" sizes="84px" />
          {children}
        </div>
      </main>
    </AccessFrame>
  );
}
