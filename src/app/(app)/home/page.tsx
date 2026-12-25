import { activeMatches } from "@/lib/active-matches";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarHeartIcon,
  CaretRightIcon,
  ChatCircleDotsIcon,
  CoffeeIcon,
  HeartIcon,
  MapPinIcon,
  MoonStarsIcon,
  SealCheckIcon,
  SparkleIcon,
  TicketIcon,
} from "@phosphor-icons/react/ssr";
import { Photo } from "@/components/ui";
import { nowMs } from "@/lib/plans";
import { requireMember, type PublicProfile } from "@/lib/session";
import type { Match, Plan } from "../plans/Planner";
import { PlanTime } from "./PlanTime";
import ideas from "./date-ideas.png";
import styles from "./home.module.css";

export const metadata = { title: "Home" };

type PickedProfile = Pick<PublicProfile, "id" | "display_name" | "photos" | "age" | "city" | "state" | "id_verified">;
type Upcoming = Pick<Plan, "match_id" | "activity" | "starts_at" | "status">;

const firstName = (name: string) => name.trim().split(/\s+/)[0];
const shortcut =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-bold shadow-sm transition hover:border-blue";

function Hero({ match, plan, invites, namesOverlap }: {
  match?: Match;
  plan?: Upcoming;
  invites: boolean;
  namesOverlap: boolean;
}) {
  const shared = match?.slots[0];
  const name = match && (namesOverlap ? match.display_name : firstName(match.display_name));
  const eyebrow = plan
    ? plan.status === "accepted" ? "Up next" : "Pending invitation"
    : !match ? "Discover" : shared ? "Shared time" : "Your match";
  const action = plan
    ? { label: "View plans", href: "/plans" }
    : !match
      ? { label: "Start swiping", href: "/discover" }
      : invites
        ? { label: "Plan a date", href: "/plans?match=" + match.mid + "#new-plan" }
        : { label: "Open chat", href: "/matches/" + match.mid };

  return (
    <section className={styles.hero + " relative isolate overflow-hidden rounded-[1.75rem] text-white"}>
      <div aria-hidden className={styles.portrait}>
        <div className={styles.orbits} />
        <div className={styles.frame}>
          {match ? (
            <Photo
              src={match.photo}
              name={match.display_name}
              className="size-full rounded-[inherit] border-[3px] border-white"
            />
          ) : (
            <div className="relative grid size-full place-items-center rounded-[inherit] border-[3px] border-white bg-linear-to-br from-[#bdeeff] via-[#5c97ff] to-[#1937ca]">
              <HeartIcon weight="fill" className="size-1/2 drop-shadow-lg" />
            </div>
          )}
        </div>
        <div className={styles.seal + " grid place-items-center rounded-full text-[#1e5eff]"}>
          {match ? <HeartIcon weight="fill" className="size-3/5" /> : <SparkleIcon weight="fill" className="size-3/5" />}
        </div>
        <SparkleIcon weight="fill" size={20} className="absolute -top-[17%] -left-[11%] text-cyan-100" />
        <SparkleIcon weight="fill" size={13} className="absolute -right-[5%] -bottom-[16%]" />
      </div>
      <div className={styles.copy + " relative"}>
        <p className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-[.12em] text-cyan-100 uppercase">
          <SparkleIcon aria-hidden weight="fill" size={15} /> {eyebrow}
        </p>
        <h2 className="mt-2 leading-[1.12] font-extrabold tracking-[-.035em]">
          {plan ? <span className="line-clamp-2">{plan.activity}</span>
            : !match ? "Find your next match"
            : invites ? "Meet up with " + name : "Chat with " + name}
        </h2>
        <p className="mt-2 text-sm leading-snug font-medium text-white/95">
          {plan ? <>With {name} · <PlanTime startsAt={plan.starts_at} /></>
            : !match ? "See who’s free when you are."
            : shared ? "You’re both free on " + shared.toLowerCase() + "."
            : "Find a time that works for both of you."}
        </p>
        <Link
          href={action.href}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#fff] px-4 text-sm font-extrabold text-[#174ad1] shadow-lg transition hover:bg-[#eaf2ff]"
        >
          {action.label} <ArrowRightIcon aria-hidden weight="bold" size={17} />
        </Link>
      </div>
    </section>
  );
}

function Heading({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
      <Link href={href} className="inline-flex min-h-11 items-center gap-0.5 text-sm font-bold text-blue hover:underline">
        {link} <CaretRightIcon aria-hidden weight="bold" size={15} />
      </Link>
    </div>
  );
}

function Matches({ matches }: { matches: Match[] }) {
  const single = matches.length === 1;
  return (
    <section>
      <Heading title="Your matches" href="/matches" link="All chats" />
      <div className="flex gap-4 overflow-x-auto p-1 pb-2">
        {matches.map((match) => (
          <Link
            key={match.mid}
            prefetch={false}
            href={"/matches/" + match.mid}
            aria-label={"Chat with " + match.display_name}
            className={"group flex items-center gap-2 hover:text-blue " + (single ? "w-full gap-4" : "w-16 shrink-0 flex-col")}
          >
            <div className="shrink-0 rounded-full bg-linear-to-br from-cyan-300 via-blue to-blue-600 p-0.5 transition group-hover:-translate-y-0.5">
              <Photo src={match.photo} name={match.display_name} className="size-[60px] rounded-full border-2 border-mist" />
            </div>
            <div className="w-full min-w-0">
              <p className={single ? "truncate font-extrabold" : "truncate text-center text-xs font-bold"}>
                {single ? match.display_name : firstName(match.display_name)}
              </p>
              {single && <p className="mt-1 text-sm text-steel">Open conversation</p>}
            </div>
            {single && (
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ice text-blue">
                <ChatCircleDotsIcon aria-hidden weight="fill" size={24} />
              </span>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}

const tile = "relative isolate overflow-hidden rounded-3xl text-white shadow-soft";

function Picks({ people }: { people: PickedProfile[] }) {
  return (
    <section>
      <Heading title="For you" href="/discover" link="Discover" />
      <div className="grid grid-cols-2 gap-3">
        {people.map((person) => (
          <Link
            key={person.id}
            href={"/profile/" + person.id}
            prefetch={false}
            className={tile + " group " + (people.length === 1 ? "col-span-2 aspect-[3/2]" : "aspect-[4/5]")}
          >
            <Photo src={person.photos[0]} name={person.display_name} className="size-full transition-transform duration-300 group-hover:scale-105" />
            <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-[#04102a] via-[#05163d4d] via-40% to-transparent p-3">
              <p className="flex items-center text-lg font-extrabold tracking-tight">
                <span className="truncate">{firstName(person.display_name)}</span>, {person.age}
                {person.id_verified && <SealCheckIcon aria-label="ID verified" weight="fill" size={18} className="ml-1 shrink-0 text-sky" />}
              </p>
              <p className="mt-1 flex items-center gap-1 text-xs font-medium">
                <MapPinIcon aria-hidden size={14} className="shrink-0" />
                <span className="truncate">{person.city}, {person.state}</span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function DateIdeas() {
  return (
    <section>
      <Heading title="Date ideas" href="/events" link="Local events" />
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Coffee & a stroll", icon: CoffeeIcon, position: "top-0 right-0" },
          { label: "Night market", icon: MoonStarsIcon, position: "bottom-0 left-0" },
        ].map(({ label, icon: Icon, position }) => (
          <div key={label} className={tile + " aspect-square bg-navy"}>
            <Image src={ideas} alt="" loading="eager" sizes="(min-width: 768px) 640px, 100vw" className={"absolute w-[202%] max-w-none " + position} />
            <div className="absolute inset-0 flex flex-col justify-end gap-1 bg-linear-to-t from-[#04102a] via-[#05163d77] via-35% to-transparent p-3">
              <Icon aria-hidden weight="fill" size={22} />
              <h3 className="text-base leading-tight font-extrabold tracking-tight">{label}</h3>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default async function HomePage() {
  const { supabase: db, profile } = await requireMember();
  const [candidates, matches, inbox, plans, invites] = await Promise.all([
    db.rpc("blue_date_discover", { saved: false }).select("id,display_name,photos,age,city,state,id_verified").limit(2),
    db.rpc("blue_date_plan_matches"),
    activeMatches(db),
    db.from("blue_date_plans")
      .select("match_id,activity,starts_at,status")
      .gt("starts_at", new Date(nowMs()).toISOString())
      .in("status", ["accepted", "pending"])
      .order("starts_at"),
    db.from("blue_date_community_settings").select("enabled").eq("key", "date_invites").single(),
  ]);

  // Only surface active conversations. Plan matches return shared slots, never a partner's private availability.
  const visible = new Set(inbox.data.map((thread) => thread.match_id));
  const recent = ((matches.data ?? []) as Match[]).filter((match) => visible.has(match.mid));
  const byId = new Map(recent.map((match) => [match.mid, match]));
  const upcoming = ((plans.data ?? []) as Upcoming[]).filter((plan) => byId.has(plan.match_id));
  const plan = upcoming.find((p) => p.status === "accepted") ?? upcoming[0];
  const featured = plan ? byId.get(plan.match_id) : recent.find((m) => m.slots.length) ?? recent[0];
  const greeting = firstName(profile.display_name);
  const namesOverlap = !!featured && firstName(featured.display_name).toLowerCase() === greeting.toLowerCase();
  const people = (candidates.data ?? []) as PickedProfile[];

  return (
    <div className="@container">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold tracking-[-.04em] wrap-anywhere sm:text-4xl">
            Hey, {namesOverlap ? profile.display_name : greeting}
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-steel">
            <MapPinIcon aria-hidden className="shrink-0 text-blue" weight="fill" size={17} />
            <span className="truncate">{profile.city}, {profile.state}</span>
          </p>
        </div>
        <Link className={shortcut} href="/plans">
          <CalendarHeartIcon aria-hidden weight="duotone" className="text-blue" size={20} /> Plans
        </Link>
      </div>
      <div className="grid items-start gap-x-8 gap-y-4 @4xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <Hero match={featured} plan={plan} invites={!!invites.data?.enabled && !plans.error} namesOverlap={namesOverlap} />
          {recent.length > 0 && <Matches matches={recent.slice(0, 10)} />}
        </div>
        <div className="min-w-0 @4xl:row-span-2">
          {people.length ? <Picks people={people} /> : <DateIdeas />}
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/likes" className={shortcut}>
            <HeartIcon aria-hidden className="text-blue" size={19} weight="fill" /> Likes
          </Link>
          {people.length > 0 && (
            <Link href="/events" className={shortcut}>
              <TicketIcon aria-hidden className="text-blue" size={19} weight="duotone" /> Local events
            </Link>
          )}
          <Link href="/discover" className={shortcut}>Discover <ArrowRightIcon aria-hidden size={17} /></Link>
        </div>
      </div>
      {[matches, inbox, plans, candidates, invites].some((result) => result.error) && (
        <p className="mt-5 text-sm text-steel" role="status">
          Some updates couldn’t load. Refresh to try again.
        </p>
      )}
    </div>
  );
}
