import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { CoinIcon, HeartIcon, UserIcon } from "@/components/ui";
import { CreatorForm } from "./CreatorForm";

export const metadata = { title: "Creator partners" };

export default function CreatorsPage() {
  return (
    <div className="bg-mist">
      <div className="bg-blue-gradient pb-24 text-white">
        <SiteHeader light />
        <div className="mx-auto max-w-3xl px-5 pt-8 text-center">
          <p className="text-sm font-bold uppercase tracking-wider text-sky">Creator partners</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">Send your audience somewhere safe. Get paid for it.</h1>
          <p className="mt-4 text-white/80">Talk about dating real men with real jobs? Partner with Blue Date and earn 20% of what your referrals pay for their first 12 months.</p>
        </div>
      </div>
      <div className="mx-auto -mt-14 grid max-w-5xl gap-4 px-5 sm:grid-cols-3">
        {[
          { Icon: UserIcon, title: "Your own link", text: "Get a link like bluedate.app/r/yourname to share in your bio and videos." },
          { Icon: HeartIcon, title: "They join free", text: "Anyone who signs up through your link is tied to you." },
          { Icon: CoinIcon, title: "You earn 20%", text: "Of every subscription and coin pack they buy for 12 months, paid monthly." },
        ].map(({ Icon, title, text }) => (
          <div key={title} className="rounded-[var(--radius-card)] bg-white p-6 shadow-card">
            <span className="bg-blue-gradient grid size-11 place-items-center rounded-2xl text-white"><Icon className="size-5" /></span>
            <h3 className="mt-3 font-extrabold">{title}</h3>
            <p className="mt-1 text-sm text-steel">{text}</p>
          </div>
        ))}
      </div>
      <section className="mx-auto max-w-2xl px-5 py-16">
        <div className="rounded-[var(--radius-card)] bg-white p-7 shadow-card">
          <h2 className="text-2xl font-extrabold">Apply to partner</h2>
          <p className="mt-1 text-sm text-steel">Payouts go out monthly through Stripe after a 30-day refund hold.</p>
          <div className="mt-6"><CreatorForm /></div>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
