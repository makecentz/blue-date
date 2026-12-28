import Link from "next/link";
import {
  CaretRightIcon, FileLockIcon, LifebuoyIcon, LockKeyIcon, ReceiptIcon,
  ScrollIcon, ShieldCheckIcon, UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import { SectionBack } from "./SectionBack";
import { SiteFooter, SiteHeader } from "./SiteHeader";
import { Logo } from "./ui";
import { PublicArt } from "./PublicArt";
import s from "./public-pages.module.css";

const pages = [
  ["Contact support", "/support", LifebuoyIcon],
  ["Stay safe", "/safety", ShieldCheckIcon],
  ["Community guidelines", "/guidelines", UsersThreeIcon],
  ["Billing and refunds", "/refunds", ReceiptIcon],
  ["Security and compliance", "/security", FileLockIcon],
  ["Privacy policy", "/privacy", LockKeyIcon],
  ["Terms of service", "/terms", ScrollIcon],
] as const;

export function TextPage({ title, children }: { title: string; children: React.ReactNode }) {
  const words = title.split(" ");
  const last = words.pop();
  const Icon = pages.find(([label]) => label === title)?.[2] ?? LockKeyIcon;
  return (
    <div className={s.page}>
      <div className="hidden lg:block"><SiteHeader /></div>
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 lg:hidden">
        <SectionBack />
        <Logo />
      </header>
      <main className="mx-auto max-w-3xl px-3 pb-[max(3rem,env(safe-area-inset-bottom))] sm:px-6 lg:max-w-6xl lg:pb-24">
        <header className="flex items-center justify-between gap-6 px-1 pt-6 pb-7 sm:px-0 md:py-12">
          <div className="min-w-0">
            <p className={s.eyebrow}><Icon size={18} weight="duotone" /> Help and policies</p>
            <h1 aria-label={title} className={s.title + " mt-4"}>{words.join(" ")} <span className={s.accent}>{last}</span></h1>
          </div>
          <PublicArt />
        </header>
        <div className="grid items-start gap-6 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:gap-8">
          <nav aria-label="Help and policies" className={s.surface + " order-last p-3 lg:sticky lg:top-6 lg:order-first lg:p-4"}>
            <h2 className="mb-3 px-3 pt-2 text-base font-extrabold tracking-tight">Help and policies</h2>
            <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
              {pages.map(([label, path, PageIcon]) => (
                <Link
                  key={path}
                  href={path}
                  aria-current={title === label ? "page" : undefined}
                  className="flex min-h-12 items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold text-steel transition hover:bg-mist hover:text-blue aria-[current=page]:bg-ice aria-[current=page]:font-bold aria-[current=page]:text-blue"
                >
                  <PageIcon size={20} className="shrink-0" weight="duotone" />
                  {label}
                  {title === label && <CaretRightIcon size={14} weight="bold" className="ml-auto shrink-0" />}
                </Link>
              ))}
            </div>
          </nav>
          <article className={s.surface + " " + s.article}>{children}</article>
        </div>
      </main>
      <div className="max-lg:hidden"><SiteFooter /></div>
    </div>
  );
}
