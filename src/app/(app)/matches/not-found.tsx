import Link from "next/link";
import { btn } from "@/components/ui";

export default function ConversationMissing() {
  return (
    <section className="rounded-3xl border border-line bg-white p-8">
      <h1 className="text-2xl font-extrabold">Conversation unavailable</h1>
      <p className="my-4 text-sm text-steel">This match is no longer active or the link has changed.</p>
      <Link href="/matches" className={btn.primary}>
        Back to messages
      </Link>
    </section>
  );
}
