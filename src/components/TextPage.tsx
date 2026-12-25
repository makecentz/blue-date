import Link from "next/link";
import { LifebuoyIcon, ShieldCheckIcon } from "@phosphor-icons/react/ssr";
import { SectionBack } from "./SectionBack";
import { SiteFooter, SiteHeader } from "./SiteHeader";

const pages = [
  ["Contact support", "/support"],
  ["Stay safe", "/safety"],
  ["Community guidelines", "/guidelines"],
  ["Billing and refunds", "/refunds"],
  ["Security and compliance", "/security"],
  ["Privacy policy", "/privacy"],
  ["Terms of service", "/terms"],
] as const;

export function TextPage({ title, children }: { title: string; children: React.ReactNode }) {
  const mobileTitle = title === "Stay safe" ? "Safety center" : title === "Contact support" ? "Support" : title;
  return (
    <div className="min-h-dvh bg-mist">
      <div className="hidden border-b border-line bg-white lg:block">
        <SiteHeader />
      </div>
      <main className="mx-auto grid max-w-6xl items-start gap-6 px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))] sm:px-6 lg:grid-cols-[245px_1fr] lg:gap-12 lg:py-14">
        <nav
          aria-label="Help and policies"
          className="order-last rounded-3xl border border-line bg-white p-4 lg:sticky lg:top-6 lg:order-first"
        >
          <h2 className="mb-3 px-3 pt-1 text-sm font-extrabold text-navy">Help and policies</h2>
          <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {pages.map(([label, path]) => (
              <Link
                key={path}
                href={path}
                aria-current={title === label ? "page" : undefined}
                className="rounded-xl px-3 py-3 text-sm font-semibold text-steel transition hover:bg-mist hover:text-blue aria-[current=page]:bg-ice aria-[current=page]:text-blue"
              >
                {label}
              </Link>
            ))}
          </div>
        </nav>
        <article className="min-w-0 max-w-3xl space-y-4 break-words leading-relaxed max-lg:text-[15px] lg:rounded-3xl lg:border lg:border-line lg:bg-white lg:p-10 [&_h2]:pt-3 [&_h2]:text-xl [&_h2]:font-extrabold [&_li]:ml-5 [&_li]:list-disc [&_li]:py-1">
          <header className="mb-6 flex items-center justify-between gap-3 lg:hidden">
            <SectionBack />
            <h1 className="text-center text-lg font-extrabold tracking-tight">{mobileTitle}</h1>
            <div className="grid size-10 shrink-0 place-items-center text-navy">
              {title === "Contact support" && <LifebuoyIcon size={24} />}
              {title === "Stay safe" && <ShieldCheckIcon size={24} />}
            </div>
          </header>
          <h1 className="mb-5 hidden text-3xl lg:block font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          {children}
        </article>
      </main>
      <div className="max-lg:hidden"><SiteFooter /></div>
    </div>
  );
}
