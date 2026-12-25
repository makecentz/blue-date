"use client";

import Link from "next/link";
import { Button } from "@/components/ui";

export default function InboxError({ retry }: { retry: () => void }) {
  return (
    <section role="alert" className="rounded-3xl border border-line bg-white p-8">
      <h1 className="text-2xl font-extrabold">Messages couldn’t load</h1>
      <p className="my-4 text-sm text-steel">
        Check your connection and try again. If the problem continues, let us know.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
      <Link href="/support" className="ml-4 text-sm font-bold text-blue">
        Get support
      </Link>
    </section>
  );
}
