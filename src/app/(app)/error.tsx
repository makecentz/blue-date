"use client";
import Link from "next/link";
import { btn } from "@/components/ui";
export default function LoadFailure({ reset }: { reset: () => void }) {
  return (
    <section role="alert" className="rounded-3xl border border-line bg-white p-8">
      <h1 className="text-2xl font-extrabold">We couldn’t load this page</h1>
      <p className="my-4 text-steel">Check your connection and try again.</p>
      <button onClick={reset} className={btn.primary}>
        Try again
      </button>
      <Link className={btn.ghost} href="/support">
        Get help
      </Link>
    </section>
  );
}
