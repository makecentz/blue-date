import { SiteFooter, SiteHeader } from "./SiteHeader";

export function TextPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="bg-blue-gradient pb-14 text-white">
        <SiteHeader light />
        <h1 className="mx-auto max-w-3xl px-5 pt-6 text-4xl font-extrabold tracking-tight">{title}</h1>
      </div>
      <article className="mx-auto max-w-3xl space-y-4 px-5 py-12 text-[15px] leading-relaxed text-ink [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-extrabold [&_li]:ml-5 [&_li]:list-disc">
        {children}
      </article>
      <SiteFooter />
    </div>
  );
}
