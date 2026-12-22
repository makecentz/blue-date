import Link from "next/link";
import { Logo, btn } from "./ui";

export function SiteHeader({ light = false }: { light?: boolean }) {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
      <Logo light={light} />
      <nav className="flex items-center gap-1 sm:gap-3">
        <Link href="/pricing" className={`hidden rounded-full px-4 py-2 text-sm font-semibold sm:block ${light ? "text-white/90 hover:bg-white/10" : "text-navy hover:bg-ice"}`}>
          Pricing
        </Link>
        <Link href="/safety" className={`hidden rounded-full px-4 py-2 text-sm font-semibold sm:block ${light ? "text-white/90 hover:bg-white/10" : "text-navy hover:bg-ice"}`}>
          Safety
        </Link>
        <Link href="/creators" className={`hidden rounded-full px-4 py-2 text-sm font-semibold md:block ${light ? "text-white/90 hover:bg-white/10" : "text-navy hover:bg-ice"}`}>
          Creators
        </Link>
        <Link href="/login" className={`${light ? btn.white : btn.primary} !px-5 !py-2.5 text-sm`}>
          Sign in
        </Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-ink text-white/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-3 max-w-sm text-sm">
            A members-only dating community for the people who keep this country running, and the singles who value a hard day&apos;s work.
          </p>
        </div>
        <ul className="space-y-2 text-sm">
          <li><Link href="/pricing" className="hover:text-white">Pricing and coins</Link></li>
          <li><Link href="/safety" className="hover:text-white">Safety</Link></li>
          <li><Link href="/creators" className="hover:text-white">Creator partners</Link></li>
        </ul>
        <ul className="space-y-2 text-sm">
          <li><Link href="/terms" className="hover:text-white">Terms</Link></li>
          <li><Link href="/guidelines" className="hover:text-white">Community guidelines</Link></li>
          <li><Link href="/refunds" className="hover:text-white">Billing and refunds</Link></li>
          <li><Link href="/support" className="hover:text-white">Support</Link></li>
          <li><Link href="/privacy" className="hover:text-white">Privacy</Link></li>
          <li><Link href="/login" className="hover:text-white">Sign in</Link></li>
        </ul>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-xs">© {new Date().getFullYear()} Blue Date. Members must be 18 or older.</p>
    </footer>
  );
}
