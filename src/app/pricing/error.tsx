"use client";

import Link from "next/link";
import s from "@/components/public-pages.module.css";
import { btn } from "@/components/ui";

export default function PricingError({ retry }: { retry: () => void }) {
  return (
    <main className={s.page + " grid place-items-center px-4 py-16"}>
      <div className={s.surface + " max-w-xl space-y-5 p-7 sm:p-10"}>
        <p className={s.eyebrow}>Memberships</p>
        <h1 className="text-3xl font-extrabold tracking-tight">We couldn’t open billing</h1>
        <p className="text-sm text-steel">
          If you recently completed checkout, check your account before trying again.
        </p>
        <div className="flex flex-wrap gap-3">
          <button className={btn.primary} onClick={retry}>
            Reload plans
          </button>
          <Link href="/account" className={btn.ghost}>
            My account
          </Link>
          <Link href="/support" className={btn.ghost}>
            Get help
          </Link>
        </div>
      </div>
    </main>
  );
}
