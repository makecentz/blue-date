import Image from "next/image";
import {
  ArrowLeftIcon, BatteryFullIcon, CalendarBlankIcon, CalendarHeartIcon, CaretRightIcon, CellSignalFullIcon,
  ChatCircleDotsIcon, CheckCircleIcon, ClockIcon, CoffeeIcon, HeartIcon, MapPinIcon,
  PaperPlaneRightIcon, SealCheckIcon, WifiHighIcon, XIcon,
} from "@phosphor-icons/react";
import maya from "@/app/(app)/discover/demo/maya.webp";
import miles from "@/app/(app)/discover/demo/miles.webp";
import zoe from "@/app/(app)/discover/demo/zoe.webp";
import claire from "@/app/(app)/discover/demo/claire.webp";
import s from "./phone.module.css";

// Only the app’s bundled demo portraits are used. Nothing in the tour writes to a member account.
const people = [
  { image: maya, name: "Maya", age: 30, trade: "Electrician" },
  { image: zoe, name: "Zoe", age: 28, trade: "Chef" },
  { image: claire, name: "Claire", age: 32, trade: "Architect" },
];

export const screens = [
  {
    label: "Discover",
    icon: HeartIcon,
    tips: [
      { icon: SealCheckIcon, title: "ID verified", detail: "Look for the blue badge on profiles that have passed an identity check." },
      { icon: CalendarHeartIcon, title: "Schedule match", subtitle: "Weekend mornings", detail: "See the times you’re both free without sharing your full work schedule." },
    ],
  },
  {
    label: "Match",
    icon: HeartIcon,
    tips: [
      { icon: HeartIcon, title: "Mutual like", detail: "You match when you both like each other. Browsing and matching are free." },
      { icon: ChatCircleDotsIcon, title: "Say hello", subtitle: "Start a conversation", detail: "To message each other, you and your match both need Deluxe or VIP." },
    ],
  },
  {
    label: "Chat",
    icon: ChatCircleDotsIcon,
    tips: [
      { icon: ChatCircleDotsIcon, title: "Private chat", detail: "This sample conversation shows two matches with Deluxe or VIP memberships." },
      { icon: ClockIcon, title: "Both free", subtitle: "Saturday morning", detail: "Choose a shared time right from your conversation to start planning a date." },
    ],
  },
  {
    label: "Plan a date",
    icon: CalendarHeartIcon,
    tips: [
      { icon: CalendarBlankIcon, title: "Pick a time", detail: "Choose a day and time that works for both shifts. Your match can suggest a change." },
      { icon: CoffeeIcon, title: "Coffee for two", subtitle: "Saturday at 10 AM", detail: "Choose a public meeting spot and send an invitation. Plans stay in the app." },
    ],
  },
];

type Props = {
  index: number;
  person: number;
  go: (to: number) => void;
  pass: () => void;
};

export const profileCount = people.length;

function StatusBar() {
  return (
    <div className={s.status} aria-hidden>
      <span>9:41</span>
      <span><CellSignalFullIcon weight="fill" /><WifiHighIcon weight="bold" /><BatteryFullIcon weight="fill" /></span>
    </div>
  );
}

export function PhoneScreen({ index, person, go, pass }: Props) {
  const { image, name, age, trade } = people[person];
  return (
    <div className={s.phone}>
      <div className={s.glass}>
        <StatusBar />
        <div className={s.screen} key={index} data-screen={index}>
          {index === 0 && (
            <>
              <div className={s.discover}>
                <Image src="/brand/blue-date.svg" alt="Blue Date" width={4220} height={874} draggable={false} unoptimized />
                <span><MapPinIcon weight="fill" /> Philadelphia</span>
              </div>
              <div className={s.profile} key={person}>
                <Image src={image} alt="" fill sizes="300px" placeholder="blur" loading="eager" draggable={false} />
                <span aria-hidden className={s.like}>Like</span>
                <span aria-hidden className={s.pass}>Pass</span>
                <div className={s.bio}>
                  <strong>{name}, {age} <SealCheckIcon weight="fill" aria-label="ID verified" /></strong>
                  <span>{trade} · Philadelphia, PA</span>
                  <small><ClockIcon weight="bold" /> Both free · Weekend mornings</small>
                </div>
              </div>
              <div className={s.actions}>
                <button onClick={pass} aria-label={"Pass on " + name + " in demo"}><XIcon weight="bold" /></button>
                <button onClick={() => go(1)} aria-label={"Like " + name + " in demo"}><HeartIcon weight="fill" /></button>
              </div>
              <b className={s.swipe}>Swipe right to like</b>
            </>
          )}
          {index === 1 && (
            <div className={s.match}>
              <div className={s.faces}>
                <Image src={miles} alt="" sizes="132px" placeholder="blur" draggable={false} />
                <Image src={image} alt="" sizes="132px" placeholder="blur" draggable={false} />
                <span><HeartIcon weight="fill" /></span>
              </div>
              <strong>It’s a match!</strong>
              <p>You and {name} liked each other.</p>
              <button className={s.cta} onClick={() => go(2)}>Send a message <ChatCircleDotsIcon weight="fill" /></button>
              <button onClick={() => go(0)} className={s.back}>Keep swiping</button>
            </div>
          )}
          {index > 1 && (
            <div className={s.heading}>
              <button aria-label="Previous demo screen" onClick={() => go(index - 1)}><ArrowLeftIcon weight="bold" /></button>
              <Image src={image} alt="" sizes="60px" draggable={false} />
              <strong>{index === 2 ? name : "Plan a date"}</strong>
              {index === 2 && <SealCheckIcon weight="fill" />}
            </div>
          )}
          {index === 2 && (
            <div className={s.messages}>
              <span><CalendarHeartIcon weight="duotone" /> Both free on weekend mornings</span>
              <small>Today</small>
              <p>Hey {name}! What’s your favorite way to spend a day off?</p>
              <p>Good coffee and a walk by the river. You?</p>
              <p>Same here! Saturday at 10?</p>
              <p>I’m in ☕</p>
              <button onClick={() => go(3)} className={s.cta}>Find a time <CalendarBlankIcon weight="bold" /></button>
            </div>
          )}
          {index === 3 && (
            <div className={s.plan}>
              <div>
                <span><Image src={image} alt="" sizes="60px" /><Image src={miles} alt="" sizes="60px" /></span>
                <strong>Weekend mornings</strong>
                You and {name} are both free.
              </div>
              <strong>Saturday</strong>
              <span className={s.days}>{["M","T","W","T","F","S","S"].map((day, i) => <span key={i}>{day}</span>)}</span>
              <span className={s.slot}><ClockIcon /> 10:00 AM <CheckCircleIcon weight="fill" /></span>
              <span className={s.slot}><CoffeeIcon /> Coffee &amp; a stroll <CaretRightIcon /></span>
              <button className={s.cta} onClick={() => go(0)}>Back to Discover <PaperPlaneRightIcon weight="fill" /></button>
            </div>
          )}
        </div>
        <div className={s.homeBar} aria-hidden />
      </div>
    </div>
  );
}
