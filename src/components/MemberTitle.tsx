import type { ReactNode } from "react";
import { BellIcon, CalendarHeartIcon, ChatsCircleIcon, GearIcon, TicketIcon, UserCircleIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import glassHeart from "./home/glass-heart.png";

const groups = {
  connections: ["Connections", ChatsCircleIcon],
  dates: ["My schedule", CalendarHeartIcon],
  events: ["In person", TicketIcon],
  activity: ["Activity", BellIcon],
  profile: ["My account", UserCircleIcon],
  privacy: ["Account & privacy", GearIcon],
} as const;

export function MemberTitle({ group, children }: { group: keyof typeof groups; children: ReactNode }) {
  const [label, Icon] = groups[group];
  return (
    <div className="min-w-0">
      <span className="mb-3 hidden w-fit items-center gap-2 rounded-full bg-ice px-3 py-1.5 text-[10px] font-extrabold tracking-[.12em] text-blue uppercase sm:inline-flex">
        <Icon size={16} weight="duotone" aria-hidden />{label}
      </span>
      <h1 className="text-[1.8rem] leading-[1.16] font-extrabold tracking-[-.043em] text-ink sm:text-[2.4rem]">
        {children}
      </h1>
    </div>
  );
}

export function HeartArt({ className }: { className: string }) {
  return <Image src={glassHeart} alt="" sizes="(min-width: 768px) 148px, 72px" className={"pointer-events-none h-auto select-none " + className} />;
}
