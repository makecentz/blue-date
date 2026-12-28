import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, CalendarHeartIcon, HeartIcon, PlusIcon, SealCheckIcon } from "@phosphor-icons/react/ssr";
import { SiteFooter } from "@/components/SiteHeader";
import { AppShowcase } from "@/components/home/AppShowcase";
import { homepageCopy } from "@/lib/homepage-copy";
import { publicPhoto } from "@/lib/profile-details";
import heart from "@/components/home/glass-heart.png";

// Keep staff-published copy fresh. The public fallback works without a database.
export const dynamic = "force-dynamic";

const frame = "mx-auto max-w-7xl px-5 sm:px-8 lg:px-12";
const heading = "text-balance text-[2rem] font-extrabold leading-[1.13] tracking-[-.039em] [word-spacing:.05em] sm:text-5xl";
const benefits = [
  { Icon: SealCheckIcon, title: "Verified profiles", body: "Look for ID and trade badges." },
  { Icon: CalendarHeartIcon, title: "Schedules that fit", body: "See when you’re both off the clock." },
  { Icon: HeartIcon, title: "Free to match", body: "Like each other to make a match." },
];

const steps = [
  ["Introduce yourself", "Add a photo, your trade and a few times you’re free. Our team reviews every application."],
  ["Find your overlap", "Swipe through profiles and look for shared time off, even if you work nights or rotating shifts."],
  ["Make a plan", "Once you match, you can chat and send a date invitation if you both have Deluxe or VIP."],
];

const questions = [
  ["Who can join Blue Date?", "Blue Date is for singles age 18 and older in the United States. Men must work in a trade or blue-collar job, and we may ask for proof. Other members can join whether or not they work in the trades."],
  ["What if I work nights or rotating shifts?", "Choose the mornings, afternoons or evenings you’re generally free on weekdays or weekends. Update your availability in settings when your shifts change."],
  ["Is Blue Date free?", "You can create a profile, browse and match for free. To chat, you and your match both need a Deluxe or VIP membership. Coins are optional."],
  ["What does verification mean?", "New applicants complete an identity check. The Trade Verified badge means our team also checked that person’s work. Neither check is a background check. Always take precautions when meeting someone new."],
  ["Can I use Blue Date on my phone?", "Yes. Open Blue Date in your phone’s browser and sign in. Store downloads are coming soon."],
];

export default async function Home() {
  const { headline, intro, announcement, image } = await homepageCopy();
  const picture = image && publicPhoto(image);
  return (
    <div className="bg-white text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:bg-white focus:p-4">
        Skip to content
      </a>
      {announcement && (
        <p className="bg-[#092351] px-5 py-3 text-center text-sm font-semibold break-words text-white">{announcement}</p>
      )}
      <main>
        <AppShowcase headline={headline} intro={intro} />
        <section className="border-b border-line/80" aria-label="Blue Date features">
          <div className={frame + " grid gap-5 py-8 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-line md:py-10"}>
            {benefits.map(({ Icon, title, body }) => (
              <div key={title} className="flex items-center gap-4 sm:flex-col sm:items-start sm:px-5 sm:first:pl-0 sm:last:pr-0 lg:flex-row lg:items-center xl:px-10">
                <span className="grid size-13 shrink-0 place-items-center rounded-[18px] bg-linear-to-br from-[#eff7ff] to-[#e5eeff] text-blue">
                  <Icon size={30} weight="duotone" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
                  <p className="mt-1 text-sm font-medium leading-relaxed text-steel">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className={frame + " grid items-center gap-10 py-16 md:grid-cols-2 md:gap-14 lg:gap-20 lg:py-28"}>
          <div className="relative rounded-[2.6rem] bg-ice/75 p-2 shadow-[0_30px_63px_-40px_#14498869]">
            <div className="relative isolate aspect-[1.22] overflow-hidden rounded-[2.15rem] bg-ice md:aspect-[.82] lg:aspect-[1.02]">
              <Image fill src={picture || "/after-work.webp"}
                alt={picture ? "" : "Two people laughing together over coffee after work"}
                sizes="(min-width:1280px) 550px, (min-width:768px) 46vw, 96vw"
                className="object-cover object-[51%_34%]" />
              <svg aria-hidden className="pointer-events-none absolute right-0 bottom-[5%] w-[48%] text-white" viewBox="0 0 245 114" fill="none">
                <path d="M3 96C31 75 71 77 94 89C73 59 32 46 47 22C58 5 86 17 98 43C105 16 132 -4 149 8C183 33 121 104 97 95C78 87 109 61 152 66C199 71 215 112 256 107"
                  stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
          <div>
            <p className="text-xs font-extrabold tracking-[.15em] text-blue uppercase">How it works</p>
            <h2 className={heading + " mt-4"}>From a first hello to <span className="text-blue">coffee for two.</span></h2>
            <ol className="mt-8 space-y-6">
              {steps.map(([title, body], i) => (
                <li key={title} className="flex gap-4">
                  <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-ice font-extrabold text-blue tabular-nums" aria-hidden>{i + 1}</span>
                  <div>
                    <h3 className="text-lg font-extrabold tracking-tight">{title}</h3>
                    <p className="mt-1.5 max-w-lg leading-relaxed text-steel">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/safety" className="mt-6 inline-flex min-h-11 items-center gap-2 font-bold text-blue hover:underline">
              Read our dating safety tips <ArrowRightIcon size={18} />
            </Link>
          </div>
        </section>

        <section className={frame}>
          <div className="blue-orbits relative isolate overflow-hidden rounded-[2.35rem] px-7 py-12 sm:p-12 lg:p-16">
            <Image src={heart} alt="" sizes="320px" className="absolute top-1/2 right-[7%] -z-10 hidden h-auto w-[28%] max-w-72 -translate-y-1/2 -rotate-12 drop-shadow-2xl md:block" />
            <h2 className={heading + " max-w-xl md:w-[63%]"}>Start with a free profile.</h2>
            <p className="mt-4 max-w-md leading-relaxed text-white/90 md:w-[59%]">
              Browse and match for free. Chat opens when you and your match both have Deluxe or VIP.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-2">
              <Link href="/login?mode=signup" className="rounded-full bg-white px-7 py-4 font-extrabold text-blue transition hover:bg-ice">Join for free</Link>
              <Link href="/pricing" className="inline-flex min-h-11 items-center gap-2 font-bold hover:underline">
                Compare plans <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        </section>

        <section className={frame + " grid items-start gap-7 py-16 md:grid-cols-[.8fr_1.2fr] lg:gap-16 lg:py-24"}>
          <h2 className={heading}>Before you join</h2>
          <div className="divide-y divide-line border-y border-line">
            {questions.map(([q, a]) => (
              <details key={q} className="group">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 font-bold hover:text-blue [&::-webkit-details-marker]:hidden">
                  {q}
                  <PlusIcon className="shrink-0 text-blue transition-transform group-open:rotate-45" size={20} />
                </summary>
                <p className="max-w-xl pb-5 leading-relaxed text-ink/75">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
