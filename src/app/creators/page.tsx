import Image from "next/image";
import { CoinsIcon, HeartIcon, LinkIcon, MegaphoneIcon } from "@phosphor-icons/react/ssr";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import s from "@/components/public-pages.module.css";
import heart from "@/components/home/glass-heart.png";
import { CreatorForm } from "./CreatorForm";

export const metadata = { title: "Creator partners" };

const benefits = [
  { Icon: LinkIcon, title: "Share your own link", text: "Get a link like bluedate.app/r/yourname to share in your bio and videos." },
  { Icon: HeartIcon, title: "Your audience joins free", text: "When someone signs up through your link, we count them as your referral." },
  { Icon: CoinsIcon, title: "Earn 20% for 12 months", text: "Get paid monthly for subscriptions and coin packs your referrals buy during their first year." },
];

export default function CreatorsPage() {
  return (
    <div className={s.page}>
      <SiteHeader />
      <main className="mx-auto grid max-w-7xl items-start gap-9 px-4 pt-9 pb-16 sm:max-w-2xl sm:px-7 sm:pt-14 lg:max-w-7xl lg:grid-cols-[1fr_1.03fr] lg:gap-12 lg:px-12 lg:py-20 xl:gap-20">
        <section className="min-w-0 px-1 lg:pt-6">
          <p className={s.eyebrow}><MegaphoneIcon weight="duotone" size={19} /> Creator partners</p>
          <h1 className={s.title + " mt-5"}>
            Introduce your audience to <span className={s.accent}>Blue Date.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-steel sm:text-lg">
            Talk about dating or life in the trades? Share Blue Date with your followers and earn 20% of what your referrals pay in their first 12 months.
          </p>
          <a href="#apply" className="mt-3 inline-flex min-h-11 items-center font-bold text-blue hover:underline lg:hidden">
            Go to the application
          </a>
          <ul className="mt-5 space-y-5 border-t border-line pt-6 lg:mt-8 lg:space-y-6 lg:pt-8">
            {benefits.map(({ Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ice text-blue">
                  <Icon weight="duotone" size={26} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed break-words text-steel">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section id="apply" className={s.surface + " min-w-0 scroll-mt-5 p-5 sm:p-9 lg:p-7 xl:p-10"}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Apply to partner</h2>
              <p className="mt-2 text-sm leading-relaxed text-steel">Payouts go out monthly through Stripe after a 30-day refund hold.</p>
            </div>
            <Image src={heart} alt="" sizes="76px" className="hidden h-auto w-[76px] shrink-0 -rotate-12 drop-shadow-lg min-[390px]:block" />
          </div>
          <div className="mt-6"><CreatorForm /></div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
