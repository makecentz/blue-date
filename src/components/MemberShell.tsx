"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  HouseIcon,
  CardsIcon,
  CompassIcon,
  HeartIcon,
  EyeIcon,
  ChatsCircleIcon,
  CalendarBlankIcon,
  BookmarkSimpleIcon,
  GearIcon,
  ShieldCheckIcon,
  SignOutIcon,
  SparkleIcon,
  TicketIcon,
  MoonIcon,
  SunIcon,
  ListIcon,
  XIcon,
  CrownSimpleIcon,
  UserCircleIcon,
  MapPinIcon,
  QuestionIcon,
} from "@phosphor-icons/react";
import { Photo, CoinIcon, Logo } from "./ui";
import { NotificationsBell } from "./NotificationsBell";
import { checkIn } from "@/app/(app)/preferences";

const items = [
  ["/home", "Home", HouseIcon],
  ["/discover", "Discover", CompassIcon],
  ["/likes", "Likes you", HeartIcon],
  ["/matches", "Messages", ChatsCircleIcon],
  ["/plans", "Date plans", CalendarBlankIcon],
  ["/viewed", "Visitors", EyeIcon],
  ["/favorites", "Favorites", BookmarkSimpleIcon],
  ["/events", "Local events", TicketIcon],
  ["/assistant", "Dating assistant", SparkleIcon],
  ["/account", "My profile", UserCircleIcon],
  ["/settings", "Settings", GearIcon],
  ["/safety", "Safety center", ShieldCheckIcon],
  ["/support", "Help & support", QuestionIcon],
] as const;

const shortcuts = [
  ["/home", "Home", HouseIcon],
  ["/likes", "Likes", HeartIcon],
  ["/discover", "Swipe", CardsIcon],
  ["/matches", "Chats", ChatsCircleIcon],
  ["/account", "Me", UserCircleIcon],
] as const;

export const MemberTheme = createContext({ dark: false, toggle: () => {} });

type Member = { name: string; city: string; state: string; coins: number; tier: string; photo?: string };

export function MemberShell({
  member: m,
  share,
  children,
}: {
  member: Member;
  share: boolean;
  children: ReactNode;
}) {
  const path = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDark(localStorage.getItem("blue-date-theme") === "dark"));
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    menu.current?.close();
  }, [path]);
  useEffect(() => {
    if (!share) return;
    const tick = () => {
      if (!document.hidden) void checkIn().catch(() => {});
    };
    tick();
    const timer = setInterval(tick, 120000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [share]);
  const toggle = () => {
    setDark(!dark);
    localStorage.setItem("blue-date-theme", dark ? "light" : "dark");
  };
  const active = (href: string) => path === href || path.startsWith(href + "/")
    || (href === "/account" && path.startsWith("/settings"));
  const detail = path.startsWith("/profile/") || path.startsWith("/settings/");
  const links = (
    <>
      <Link href="/account" className="mb-5 flex items-center gap-3 px-2">
        <Photo src={m.photo} name={m.name} className="size-12 shrink-0 rounded-full" />
        <div className="min-w-0">
          <div className="truncate font-extrabold">{m.name}</div>
          <div className="mt-0.5 truncate text-xs font-medium text-steel">
            {m.city}, {m.state}
          </div>
        </div>
      </Link>
      {items.map(([href, label, Icon]) => (
        <div key={href} className={href === "/events" || href === "/account" ? "mt-3 border-t border-line pt-3" : ""}>
          <Link
            href={href}
            onClick={() => menu.current?.close()}
            aria-current={active(href) ? "page" : undefined}
            className={
              "flex items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-[14px] font-semibold transition max-lg:min-h-12 " +
              (active(href) ? "bg-ice font-extrabold text-blue" : "text-steel hover:bg-mist hover:text-ink")
            }
          >
            <Icon size={21} weight={active(href) ? "fill" : "regular"} />
            {label}
          </Link>
        </div>
      ))}
      <form action="/auth/signout" method="post">
        <button className="flex w-full items-center gap-3.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-steel hover:bg-mist max-lg:min-h-12">
          <SignOutIcon size={21} />
          Sign out
        </button>
      </form>
    </>
  );
  return (
    <div className="member min-h-dvh bg-mist text-ink" data-theme={dark ? "dark" : "light"} data-home={path === "/home" || undefined}>
      <header className={"sticky top-0 z-30 border-b border-line bg-white max-lg:pt-[env(safe-area-inset-top)] " + (path === "/home" ? "" : "max-lg:hidden")}>
        <div className="mx-auto flex h-16 max-w-[1480px] items-center gap-1 px-2 sm:gap-6 sm:px-7 lg:h-[72px]">
          <button className="grid size-11 shrink-0 place-items-center lg:hidden" aria-label="Open navigation" onClick={() => menu.current?.showModal()}>
            <ListIcon size={24} />
          </button>
          <div className="mr-auto max-[380px]:[&>a>span:last-child]:text-base max-[350px]:[&>a>span:last-child]:sr-only lg:mr-0 lg:w-[214px]">
            <Logo />
          </div>
          <Link
            href="/account/edit"
            className="mr-auto hidden items-center gap-2 text-sm font-semibold text-steel hover:text-blue lg:flex"
          >
            <MapPinIcon size={18} weight="fill" />
            {m.city}, {m.state}
          </Link>
          <Link
            href="/pricing"
            className="hidden items-center gap-2 rounded-full bg-ice px-4 py-2 text-sm font-bold text-blue sm:flex"
          >
            <CrownSimpleIcon weight="fill" size={18} />
            {m.tier === "free" ? "Upgrade" : m.tier.toUpperCase()}
          </Link>
          <Link
            href="/pricing#coins"
            aria-label={m.coins + " coins, shop"}
            className="flex items-center justify-center gap-1.5 text-sm font-bold max-lg:min-h-11 max-lg:min-w-11"
          >
            <CoinIcon />
            {m.coins}
          </Link>
          <button
            className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-ice max-lg:size-11"
            aria-label={dark ? "Day mode" : "Night mode"}
            onClick={toggle}
          >
            {dark ? <SunIcon size={21} /> : <MoonIcon size={21} />}
          </button>
          <NotificationsBell />
          <Link href="/account" className="hidden sm:block" aria-label="Open my profile">
            <Photo src={m.photo} name={m.name} className="size-10 rounded-full ring-2 ring-line" />
          </Link>
        </div>
      </header>
      <div className="member-page mx-auto grid max-w-[1480px] grid-cols-[minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="sticky top-[73px] hidden h-[calc(100dvh-73px)] overflow-y-auto border-r border-line bg-white px-5 py-7 lg:block">
          <nav aria-label="Member pages">{links}</nav>
        </aside>
        <main className="min-w-0 px-4 pt-5 pb-28 sm:px-7 sm:pt-8 lg:pb-12 xl:px-10">
          <MemberTheme.Provider value={{ dark, toggle }}>{children}</MemberTheme.Provider>
        </main>
      </div>
      <dialog
        ref={menu}
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-dvh w-72 overflow-y-auto overscroll-contain bg-white p-5 pt-[max(20px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] pl-[max(20px,env(safe-area-inset-left))] text-ink backdrop:bg-black/40"
      >
        <div className="mb-7 flex items-center justify-between">
          <Logo />
          <button className="grid size-11 place-items-center" aria-label="Close navigation" onClick={() => menu.current?.close()}>
            <XIcon size={22} />
          </button>
        </div>
        <nav>{links}</nav>
      </dialog>
      {!detail && <nav
        aria-label="Member shortcuts"
        className="fixed inset-x-0 bottom-0 z-30 flex shrink-0 border-t border-line bg-white px-1 pt-2 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgb(15_47_117/0.06)] lg:hidden"
      >
        {shortcuts.map(([href, label, Icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={active(href) ? "page" : undefined}
            className={
              "flex min-h-12 flex-1 flex-col items-center gap-1 rounded-xl py-1 text-[11px] leading-4 transition-colors active:text-blue " +
              (active(href) ? "font-extrabold text-blue" : "font-semibold text-steel")
            }
          >
            {href === "/discover" ? (
              <span className="bg-blue-gradient -mt-7 grid size-[54px] place-items-center rounded-full border-[3px] border-white text-white shadow-[0_7px_18px_-5px_rgb(30_94_255/0.55)]">
                <Icon size={27} className="-rotate-12" weight={active(href) ? "fill" : "bold"} aria-hidden />
              </span>
            ) : (
              <Icon size={23} className="h-6" weight={active(href) ? "fill" : "regular"} aria-hidden />
            )}
            {label}
          </Link>
        ))}
      </nav>}
    </div>
  );
}
