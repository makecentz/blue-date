import Link from "next/link";
import type { ReactNode } from "react";
import { LockKeyIcon, CreditCardIcon, ListIcon, UserCheckIcon, XIcon } from "@phosphor-icons/react/ssr";
import { Logo } from "./ui";
import s from "./navigation.module.css";

const links = [
  ["How it works", "/#how"],
  ["Pricing", "/pricing"],
  ["Safety", "/safety"],
  ["Creators", "/creators"],
] as const;

export function SiteHeader({ light = false, tour }: { light?: boolean; tour?: ReactNode }) {
  const header = (
    <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-8 sm:py-5 lg:px-12">
      <Logo light={light} />
      <nav aria-label="Main" className={`hidden items-center gap-6 text-sm font-semibold ${!light ? "lg:flex xl:gap-8" : "md:flex lg:gap-10"}`}>
        {tour ?? (!light && <Link href="/#app-tour">App tour</Link>)}
        {links.map(([title, href]) => (
          <Link
            key={href}
            href={href}
            className={light ? "text-white/90 hover:text-white" : "text-ink/80 hover:text-blue"}
          >
            {title}
          </Link>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-2 sm:gap-5">
        <Link
          href="/login"
          className={
            "inline-flex min-h-11 items-center px-1.5 text-sm font-bold " +
            (light ? "text-white hover:underline" : "text-ink hover:text-blue")
          }
        >
          Sign in
        </Link>
        <Link
          href="/login?mode=signup"
          className={
            "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold transition active:scale-95 max-[360px]:hidden sm:px-6 " +
            (light ? "bg-white text-blue hover:bg-ice" : "bg-blue text-white hover:bg-blue-600")
          }
        >
          Join free
        </Link>
        <button
          popoverTarget="site-menu"
          aria-label="Open navigation"
          className={
            "grid size-10 place-items-center rounded-full " +
            (!light ? "lg:hidden " : "md:hidden ") +
            (light ? "text-white hover:bg-white/10" : "hover:bg-ice")
          }
        >
          <ListIcon size={24} />
        </button>
        <nav
          popover="auto"
          id="site-menu"
          aria-label="Mobile menu"
          className={`fixed inset-auto top-3 right-3 m-0 w-[min(20rem,calc(100%-1.5rem))] rounded-3xl border border-line bg-white p-3 text-ink shadow-card backdrop:bg-black/20 ${!light ? "lg:hidden" : "md:hidden"}`}
        >
          <div className="flex items-center justify-between px-3">
            <Logo />
            <button
              aria-label="Close navigation"
              className="grid size-11 place-items-center"
              popoverTarget="site-menu"
              popoverTargetAction="hide"
            >
              <XIcon size={20} />
            </button>
          </div>
          {!light && <a className="block rounded-xl px-3 py-3 text-sm font-bold text-blue hover:bg-mist" href={tour ? "#app-tour" : "/#app-tour"}>App tour</a>}
          {[...links, ["Get support", "/support"], ["Join free", "/login?mode=signup"]].map(([title, href]) => (
            <a
              key={href}
              href={href}
              className="block rounded-xl px-3 py-3 text-sm font-bold hover:bg-mist last:text-blue"
            >
              {title}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
  if (light) return header;
  const bar = <div className={s.nav}>{header}</div>;
  return tour ? bar : <div className={s.spacer}>{bar}</div>;
}

const footerLinks = [
  [
    "Explore",
    [
      ["App tour", "/#app-tour"],
      ["How it works", "/#how"],
      ["Plans and coins", "/pricing"],
      ["Creator partners", "/creators"],
      ["Sign in", "/login"],
    ],
  ],
  [
    "Community",
    [
      ["Safety center", "/safety"],
      ["Guidelines", "/guidelines"],
      ["Get support", "/support"],
      ["Make a complaint", "/security#complaints"],
    ],
  ],
  [
    "Policies",
    [
      ["Terms of service", "/terms"],
      ["Privacy", "/privacy"],
      ["Security and compliance", "/security"],
      ["Billing and refunds", "/refunds"],
    ],
  ],
] as const;

// Only list protections the app really has. Details are on /security.
const assurances = [
  [LockKeyIcon, "Encrypted connection"],
  [CreditCardIcon, "Payments and ID checks by Stripe"],
  [UserCheckIcon, "Applications reviewed by people"],
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-[#091c40] text-white">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-2 gap-x-6 gap-y-9 py-12 sm:grid-cols-3 lg:grid-cols-[2fr_repeat(3,1fr)] lg:py-16">
          <div className="col-span-full lg:col-span-1">
            <Logo light />
            <p className="mt-4 max-w-72 text-sm leading-relaxed text-white/75">
              Dating for people who work in the trades and the people who want to meet them.
            </p>
          </div>
          {footerLinks.map(([title, items]) => (
            <nav key={title} aria-label={title}>
              <h2 className="mb-4 font-bold">{title}</h2>
              <ul className="space-y-3 text-sm text-white/75">
                {items.map(([label, path]) => (
                  <li key={path}>
                    <Link href={path} className="hover:text-white hover:underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <ul
          aria-label="How we protect you"
          className="flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 py-6 text-sm font-semibold text-white/90"
        >
          {assurances.map(([Icon, label]) => (
            <li key={label} className="flex items-center gap-2">
              <Icon size={19} className="shrink-0" /> {label}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-between gap-2 border-t border-white/15 py-6 text-xs text-white/75">
          <span>© {new Date().getFullYear()} Blue Date</span>
          <div className="flex items-center gap-4">
            <span>United States · Ages 18+</span>
            <Link href="/admin" prefetch={false} className="-my-3 py-3 hover:text-white hover:underline">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
