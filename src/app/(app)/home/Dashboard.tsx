import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CalendarHeartIcon,
  CardsIcon,
  CaretRightIcon,
  ChatCircleDotsIcon,
  ClockIcon,
  CoffeeIcon,
  HeartIcon,
  MapPinIcon,
  MoonStarsIcon,
  PencilSimpleIcon,
  PlusIcon,
  SealCheckIcon,
  SparkleIcon,
  TicketIcon,
} from "@phosphor-icons/react/ssr";
import heart from "@/components/home/glass-heart.png";
import { Photo } from "@/components/ui";
import type { Profile, PublicProfile } from "@/lib/session";
import type { Match, Plan } from "../plans/Planner";
import { PlanTime } from "./PlanTime";
import ideas from "./date-ideas.png";
import s from "./home.module.css";

type DashboardMatch = Pick<Match, "mid" | "display_name" | "photo" | "slots">;
export type PickedProfile = Pick<PublicProfile, "id" | "display_name" | "photos" | "age" | "city" | "state" | "id_verified">;
export type Upcoming = Pick<Plan, "match_id" | "activity" | "starts_at" | "status">;
type Props = {
  profile: Pick<Profile, "display_name" | "city" | "state" | "availability">;
  matches: DashboardMatch[];
  upcoming: Upcoming[];
  people: PickedProfile[];
  invites: boolean;
  matchesUnavailable?: boolean;
};

const firstName = (name: string) => name.trim().split(/\s+/)[0];

function Feature({ match, plan, invites, namesOverlap }: {
  match?: DashboardMatch;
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
    <section className={s.feature}>
      <div aria-hidden className={s.art}>
        <div className={s.orbits} />
        <div className={s.frame}>
          {match ? (
            <Photo src={match.photo} name={match.display_name} className="size-full rounded-[inherit]" />
          ) : (
            <div className={s.couple}>
              <Image src={ideas} alt="" sizes="(max-width: 600px) 265px, 390px" loading="eager" />
            </div>
          )}
        </div>
        <Image className={s.heart} src={heart} alt="" sizes="95px" loading="eager" />
        <SparkleIcon weight="fill" />
        <SparkleIcon weight="fill" />
      </div>
      <div className={s.copy}>
        <p className={s.eyebrow}>
          {match ? <CalendarHeartIcon aria-hidden weight="duotone" /> : <CardsIcon aria-hidden weight="duotone" />}
          {eyebrow}
        </p>
        <h2>
          {plan ? <span className="line-clamp-2">{plan.activity.split("\n")[0]}</span>
            : match ? <>{invites ? "Meet up with " : "Chat with "}<em>{name}</em></>
            : <>Find your <em>next match.</em></>}
        </h2>
        <p className={s.subtitle}>
          {plan ? <>With {name}<br /><PlanTime startsAt={plan.starts_at} /></>
            : !match ? "See who’s free when you are."
            : shared ? "You’re both free on " + shared.toLowerCase() + "."
            : "Find a time that works for both of you."}
        </p>
        <Link href={action.href} className={s.primary}>
          {action.label} <span><ArrowRightIcon aria-hidden weight="bold" size={17} /></span>
        </Link>
      </div>
    </section>
  );
}

function Heading({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className={s.heading}>
      <h2>{title}</h2>
      <Link href={href}>{link} <CaretRightIcon aria-hidden weight="bold" size={14} /></Link>
    </div>
  );
}

function Matches({ matches, unavailable, showEvents }: {
  matches: DashboardMatch[];
  unavailable?: boolean;
  showEvents: boolean;
}) {
  const single = matches.length === 1;
  return (
    <section>
      <Heading title="Your matches" href="/matches" link="All chats" />
      {matches.length ? (
        <div className={s.row}>
          {matches.slice(0, 10).map((match) => (
            <Link
              key={match.mid}
              prefetch={false}
              href={"/matches/" + match.mid}
              aria-label={"Chat with " + match.display_name}
              className={single ? s.single : s.match}
            >
              <div className={s.ring}>
                <Photo src={match.photo} name={match.display_name} className="size-14 rounded-full border-2 border-white" />
              </div>
              <div className="min-w-0">
                <p className="truncate">{single ? match.display_name : firstName(match.display_name)}</p>
                {single && <small>{match.slots[0] ? "Both free · " + match.slots[0] : "Open conversation"}</small>}
              </div>
              {single && <ChatCircleDotsIcon aria-hidden size={28} weight="duotone" />}
            </Link>
          ))}
        </div>
      ) : (
        <div className={s.empty}>
          <span><ChatCircleDotsIcon aria-hidden size={29} weight="duotone" /></span>
          <p>{unavailable ? "Your matches couldn’t load. Try refreshing the page." : "When you and someone else like each other, your match appears here."}</p>
        </div>
      )}
      <nav className={s.links} aria-label="Explore Blue Date">
        <Link href="/likes"><HeartIcon aria-hidden weight="fill" /> Likes</Link>
        {showEvents && <Link href="/events"><TicketIcon aria-hidden weight="duotone" /> Local events</Link>}
        <Link href="/discover"><CardsIcon aria-hidden weight="duotone" /> Discover</Link>
      </nav>
    </section>
  );
}

function Picks({ people }: { people: PickedProfile[] }) {
  return (
    <section className={s.gallery}>
      <Heading title="For you" href="/discover" link="Discover" />
      <div className={s.tiles}>
        {people.map((person) => (
          <Link key={person.id} href={"/profile/" + person.id} prefetch={false} className={s.tile}>
            <Photo src={person.photos[0]} name={person.display_name} className={s.photo} />
            <span className={s.open}><ArrowUpRightIcon aria-hidden weight="bold" /></span>
            <div className={s.caption}>
              <h3>
                <span className="truncate">{firstName(person.display_name)}</span>, {person.age}
                {person.id_verified && <SealCheckIcon aria-label="ID verified" weight="fill" />}
              </h3>
              <p><MapPinIcon aria-hidden size={14} weight="fill" /> <span className="truncate">{person.city}, {person.state}</span></p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

const suggestions = [
  { label: "Coffee & a stroll", icon: CoffeeIcon, position: "top-0 right-0", hint: "Grab coffee to go and walk a loop around a busy park." },
  { label: "Night market", icon: MoonStarsIcon, position: "bottom-0 left-0", hint: "Take turns choosing snacks to share at a local market." },
];

function DateIdeas() {
  return (
    <section className={s.gallery}>
      <Heading title="Date ideas" href="/events" link="Local events" />
      <div className={s.tiles}>
        {suggestions.map(({ label, icon: Icon, position, hint }) => (
          <details key={label} className={s.tile}>
            <summary>
              <span className={s.scene}>
                <Image loading="eager" src={ideas} alt="" sizes="(min-width: 600px) 640px, 100vw" className={position} />
              </span>
              <span className={s.open}><PlusIcon aria-hidden weight="bold" /></span>
              <span className={s.caption}><Icon aria-hidden weight="fill" />{label}</span>
            </summary>
            <p>{hint}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Availability({ times }: { times: string[] }) {
  return (
    <section className={s.schedule}>
      <div className={s.heading}><h2>Your free time</h2></div>
      {times.length ? (
        <ul className={s.slots}>
          {times.map(time => (
            <li key={time}>
              <ClockIcon aria-hidden weight="duotone" />{time}
            </li>
          ))}
        </ul>
      ) : (
        <div className={s.empty}>
          <span><CalendarHeartIcon aria-hidden size={29} weight="duotone" /></span>
          <p>Share your free time to see when your schedules line up.</p>
        </div>
      )}
      <Link className={s.edit} href="/account/edit#Schedule">
        <PencilSimpleIcon aria-hidden weight="bold" />
        {times.length ? "Update my schedule" : "Choose my availability"}
      </Link>
    </section>
  );
}

export function Dashboard({ profile, matches, people, upcoming, invites, matchesUnavailable }: Props) {
  const plan = upcoming.find((p) => p.status === "accepted") ?? upcoming[0];
  const featured = plan ? matches.find((m) => m.mid === plan.match_id) : matches.find((m) => m.slots.length) ?? matches[0];
  const greeting = firstName(profile.display_name);
  const namesOverlap = !!featured && firstName(featured.display_name).toLowerCase() === greeting.toLowerCase();
  return (
    <div className={s.dashboard}>
      <div className={s.welcome}>
        <div className="min-w-0">
          <h1>Hey, <span>{namesOverlap ? profile.display_name : greeting}</span></h1>
          <p>
            <MapPinIcon aria-hidden className="shrink-0 text-blue" weight="fill" size={16} />
            <span className="truncate">{profile.city}, {profile.state}</span>
          </p>
        </div>
        <Link href="/plans" className={s.plans}>
          <CalendarHeartIcon aria-hidden weight="duotone" size={22} /> Plans
          {upcoming.length > 0 && <span>{upcoming.length}</span>}
        </Link>
      </div>
      <div className={s.grid}>
        <Feature match={featured} plan={plan} invites={invites} namesOverlap={namesOverlap} />
        {people.length ? <Picks people={people} /> : <DateIdeas />}
        <Matches matches={matches} unavailable={matchesUnavailable} showEvents={people.length > 0} />
        <Availability times={profile.availability ?? []} />
      </div>
    </div>
  );
}
