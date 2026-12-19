import Link from "next/link";
import { BottomNav } from "@/components/BottomNav";
import { CoinIcon, Logo } from "@/components/ui";
import { requireMember } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireMember();
  return (
    <div className="min-h-dvh bg-mist">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between bg-mist/85 px-5 pt-[max(env(safe-area-inset-top),14px)] pb-3 backdrop-blur">
          <Logo />
          <div className="flex items-center gap-2">
            {profile.tier !== "free" && (
              <span className="rounded-full bg-navy px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">
                {profile.tier}
              </span>
            )}
            <Link
              href="/pricing#coins"
              className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-bold shadow-soft ring-1 ring-line"
            >
              <CoinIcon className="size-5" /> {profile.coins}
            </Link>
          </div>
        </header>
        <main className="flex-1 px-5 pb-32">{children}</main>
      </div>
      <BottomNav />
    </div>
  );
}
