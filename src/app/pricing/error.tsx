"use client";

import Link from "next/link";
import { btn } from "@/components/ui";

export default function PricingError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto my-16 max-w-xl space-y-4 rounded-3xl border border-line bg-white p-8">
      <h1 className="text-2xl font-extrabold">We couldn’t open billing</h1>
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
    </main>
  );
}
