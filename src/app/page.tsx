import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  CalendarHeartIcon,
  ChatCircleDotsIcon,
  PlusIcon,
  SealCheckIcon,
} from "@phosphor-icons/react/ssr";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Logo } from "@/components/ui";
import { homepageCopy } from "@/lib/homepage-copy";
import { publicPhoto } from "@/lib/profile-details";
import dateIdeas from "./(app)/home/date-ideas.png";

// Keep staff-published copy fresh. The public fallback works without a database.
export const dynamic = "force-dynamic";

const frame = "mx-auto max-w-7xl px-5 sm:px-8 lg:px-12";
const heading = "text-balance text-[2rem] font-extrabold leading-[1.13] tracking-[-.045em] sm:text-5xl";
const primary =
  "group inline-flex min-h-14 items-center justify-center gap-4 rounded-full bg-blue px-7 font-bold text-white shadow-[0_7px_16px_-8px_rgb(28_76_190_/_0.55)] transition hover:bg-blue-600 active:scale-[.98]";

const benefits = [
  { Icon: CalendarHeartIcon, title: "Find time together", body: "See where your days off overlap." },
  {
    Icon: SealCheckIcon,
    title: "Know who you’re meeting",
    body: "Look for ID and trade verification badges.",
  },
  { Icon: ChatCircleDotsIcon, title: "Chat with members", body: "Deluxe and VIP members can talk to each other." },
];

const steps = [
  ["Introduce yourself", "Share a few photos, what you do for work and how you like to spend your time off."],
  [
    "Get verified",
    "Complete a photo ID and selfie check. Our team reviews your application before you appear in Discover.",
  ],
  [
    "Plan a first date",
    "Like each other to match. With Deluxe or VIP on both sides, you can chat, pick a time you’re both free and send a date invitation.",
  ],
];

const questions = [
  [
    "Who can join Blue Date?",
    "Blue Date is for singles age 18 and older in the United States. Men must work in a trade or blue-collar job, and we may ask for proof. Other members can join whether or not they work in the trades.",
  ],
  [
    "What if I work nights or rotating shifts?",
    "Choose the mornings, afternoons or evenings you’re generally free on weekdays or weekends. You can change your availability when your shifts change.",
  ],
  [
    "Is Blue Date free?",
    "You can create a profile, browse and match for free. To chat, you and your match both need a Deluxe or VIP membership. Coins are optional.",
  ],
  [
    "What does verification mean?",
    "New applicants complete an identity check. The Trade Verified badge means our team also checked that person’s work. Neither check is a background check. Always take precautions when meeting someone new.",
  ],
];

export default async function Home() {
  const { headline, intro, announcement, image } = await homepageCopy();
  const picture = image && publicPhoto(image);
  return (
    <div className="bg-white text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:bg-white focus:p-4"
      >
        Skip to content
      </a>
      {announcement && (
        <p className="bg-[#092351] px-5 py-3 text-center text-sm font-semibold break-words text-white">
          {announcement}
        </p>
      )}
      <div className="hidden border-b border-line md:block">
        <SiteHeader />
      </div>
      <main id="main">
        <section className="relative isolate flex min-h-svh flex-col justify-between overflow-hidden bg-[#061743] px-5 pt-[max(1.375rem,env(safe-area-inset-top))] pb-[max(1.875rem,env(safe-area-inset-bottom))] text-white md:hidden">
          <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[62%] overflow-hidden">
            {picture ? (
              <Image src={picture} alt="" fill loading="eager" sizes="(max-width: 767px) max(100vw, 62vh), 1px" className="object-cover object-[50%_32%]" />
            ) : (
              // The couple occupies the upper left of the shared 2×2 lifestyle artwork.
              <div className="absolute top-0 left-1/2 aspect-square h-full min-w-full -translate-x-1/2">
                <Image src={dateIdeas} alt="" loading="eager" sizes="(max-width: 767px) max(202vw, 126vh), 1px" className="absolute top-0 left-0 w-[201%] max-w-none" />
              </div>
            )}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,#031634aa,transparent_35%,#06174312_58%,#061743_99%)]" />
          </div>
          <Logo light className="self-start drop-shadow-md" />
          <div className="mx-auto mt-[32svh] w-full max-w-md">
            <h1 className="text-[clamp(2.35rem,11.5vw,3.45rem)] leading-[1.045] font-extrabold tracking-[-.055em] [overflow-wrap:anywhere]">
              {headline || <>Find love on <span className="block text-[#78c3ff]">your schedule.</span></>}
            </h1>
            <p className="mt-4 text-base leading-relaxed break-words text-[#e1edff]">
              {intro || "Meet people who get your hours, your trade and your time off."}
            </p>
            <div className="mt-6 grid gap-3">
              <Link className={primary + " bg-linear-to-br from-[#4084ff] via-blue to-[#104ad9]"} href="/login?mode=signup">
                Join Blue Date <ArrowRightIcon size={19} weight="bold" />
              </Link>
              <Link className="inline-flex min-h-14 items-center justify-center rounded-full border border-white/30 bg-white/15 font-extrabold transition hover:bg-white/25" href="/login">
                Sign in
              </Link>
            </div>
            <p className="mt-4 text-center text-xs text-[#c5d6f7]">
              For adults 18+ &nbsp; · &nbsp; <Link className="py-3" href="/terms">Terms</Link> &amp; <Link className="py-3" href="/privacy">privacy</Link>
            </p>
          </div>
        </section>
        <section
          className={
            frame +
            " hidden items-center gap-9 py-10 sm:py-14 md:grid md:grid-cols-[1fr_1.06fr] md:gap-8 lg:gap-12 lg:py-[clamp(3rem,5vw,5.25rem)]"
          }
        >
          <div className="min-w-0">
            <p className="flex items-center gap-3 text-xs font-extrabold tracking-[.16em] text-blue uppercase">
              <span className="h-[2px] w-8 bg-current" aria-hidden />
              Dating for the trades
            </p>
            <h1
              className={
                "mt-5 text-balance leading-[1.06] font-extrabold tracking-[-.061em] [overflow-wrap:anywhere] " +
                (headline && headline.length > 37
                  ? "text-[clamp(2.5rem,4.4vw,4rem)]"
                  : "text-[clamp(2.65rem,11.5vw,4.6rem)] md:text-[clamp(2.9rem,5.52vw,4.65rem)]")
              }
            >
              {headline || (
                <>
                  Find love on{" "}
                  <span className="block text-blue">
                    your{" "}
                    <span className="relative inline-block">
                      schedule.
                      <svg
                        className="absolute -bottom-[.23em] left-0 h-[.25em] w-full text-blue"
                        viewBox="0 0 320 22"
                        preserveAspectRatio="none"
                        fill="none"
                        aria-hidden
                      >
                        <path d="M2 19C68 0 232 -6 316 14C235 5 104 8 2 19Z" fill="currentColor" />
                      </svg>
                    </span>
                  </span>
                </>
              )}
            </h1>
            <p className="mt-8 max-w-[29rem] text-pretty text-base leading-[1.7] break-words text-ink/75 sm:text-lg lg:mt-10">
              {intro ||
                "Meet blue-collar singles and people who get shift work. See when you’re both free and turn a good conversation into a date."}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 lg:mt-9">
              <Link className={primary} href="/login?mode=signup">
                Join for free{" "}
                <ArrowRightIcon
                  className="transition-transform group-hover:translate-x-1"
                  weight="bold"
                  size={18}
                />
              </Link>
              <a href="#how" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold hover:text-blue">
                How it works <ArrowDownIcon size={16} weight="bold" />
              </a>
            </div>
          </div>
          <div className="relative isolate aspect-[1.36] overflow-hidden rounded-[1.8rem] bg-ice md:aspect-[.95] md:rounded-[2.5rem] lg:aspect-[1.12]">
            <Image
              preload
              fill
              src={picture || "/after-work.webp"}
              alt={picture ? "" : "Two people laughing together over coffee after work"}
              sizes="(min-width:1280px) 590px, (min-width:768px) 49vw, 100vw"
              className="object-cover object-[50%_32%]"
            />
            <svg
              aria-hidden
              className="pointer-events-none absolute right-0 bottom-[4%] w-[41%] text-white"
              viewBox="0 0 245 114"
              fill="none"
            >
              <path
                d="M3 96C31 75 71 77 94 89C73 59 32 46 47 22C58 5 86 17 98 43C105 16 132 -4 149 8C183 33 121 104 97 95C78 87 109 61 152 66C199 71 215 112 256 107"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </section>

        <section aria-label="Member benefits" className="border-y border-line bg-mist">
          <div className={frame + " grid gap-6 py-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-line lg:py-10"}>
            {benefits.map(({ Icon, title, body }) => (
              <div
                key={title}
                className="flex items-center gap-4 md:flex-col md:items-start md:px-5 md:first:pl-0 md:last:pr-0 lg:flex-row lg:items-center xl:px-9"
              >
                <Icon size={38} weight="duotone" className="shrink-0 text-blue" />
                <div>
                  <h2 className="font-extrabold tracking-tight">{title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-ink/70">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className={frame + " grid gap-9 py-16 md:grid-cols-[.86fr_1.14fr] md:gap-16 lg:py-24"}>
          <div>
            <p className="text-xs font-extrabold tracking-[.15em] text-blue uppercase">How it works</p>
            <h2 className={heading + " mt-4 max-w-md"}>From a first hello to coffee for two.</h2>
            <Link
              href="/safety"
              className="mt-6 inline-flex items-center gap-2 font-bold text-blue hover:underline"
            >
              Read our dating safety tips <ArrowRightIcon size={18} />
            </Link>
          </div>
          <ol className="divide-y divide-line">
            {steps.map(([title, body], i) => (
              <li key={title} className="flex gap-5 py-6 first:pt-0 last:pb-0 sm:gap-8">
                <span className="text-xl font-extrabold tracking-tight text-blue tabular-nums" aria-hidden>
                  0{i + 1}
                </span>
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight">{title}</h3>
                  <p className="mt-2 max-w-lg leading-relaxed text-ink/70">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className={frame}>
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#0a285e] px-7 py-10 text-white sm:p-12 lg:p-16">
            <svg
              aria-hidden
              viewBox="0 0 380 320"
              className="absolute -top-[5%] -right-6 -z-10 hidden h-[120%] w-auto text-blue md:block"
              fill="none"
            >
              <path
                d="M55 369C108 289 186 275 162 200C153 169 110 175 107 205C101 258 159 280 205 294C244 242 266 195 245 165C225 135 178 145 162 200M196 284C234 295 271 282 285 252C321 174 277 64 391 25"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="26"
              />
            </svg>
            <h2 className={heading + " max-w-xl"}>Start with a free profile.</h2>
            <p className="mt-4 max-w-md leading-relaxed text-white/80">
              Deluxe and VIP add extras like unlimited likes and the option to see who’s viewed your profile.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-6">
              <Link
                href="/login?mode=signup"
                className="rounded-full bg-white px-6 py-3.5 font-bold text-[#0a285e] transition hover:bg-ice"
              >
                Apply free
              </Link>
              <Link href="/pricing" className="inline-flex items-center gap-2 font-bold hover:underline">
                Compare plans <ArrowRightIcon size={18} />
              </Link>
            </div>
          </div>
        </section>

        <section
          className={frame + " grid items-start gap-7 py-16 md:grid-cols-[.86fr_1.14fr] lg:gap-16 lg:py-24"}
        >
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
