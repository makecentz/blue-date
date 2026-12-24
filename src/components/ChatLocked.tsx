import Link from "next/link";
import { LockSimpleIcon } from "@phosphor-icons/react/ssr";
import { chatLock, type ChatAccess } from "@/lib/chat-access";
import { btn } from "./ui";

export function ChatLocked({ name, access }: { name: string; access: ChatAccess }) {
  const lock = chatLock(name, access);
  if (!lock) return null;
  return (
    <section aria-label="Membership needed" className="rounded-2xl bg-ice p-4 text-center">
      <p className="flex items-center justify-center gap-2 font-extrabold [overflow-wrap:anywhere]">
        <LockSimpleIcon size={19} weight="fill" className="shrink-0 text-blue" /> {lock.title}
      </p>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-steel [overflow-wrap:anywhere]">{lock.body}</p>
      {lock.upgrade && (
        <Link href="/pricing" className={btn.primary + " mt-3 w-full max-w-xs"}>
          Upgrade to chat
        </Link>
      )}
    </section>
  );
}
