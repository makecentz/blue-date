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
  CaretRightIcon,
} from "@phosphor-icons/react";
import { Photo, CoinIcon, Logo } from "./ui";
import s from "./member.module.css";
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
  const active = (href: string) => path === href || path.startsWith(href + "/");
  const detail = path.startsWith("/profile/") || path.startsWith("/settings/");
  const compact = !["/home", "/account", "/settings", "/plans", "/notifications", "/events"].includes(path);
  const links = (
    <>
      <Link href="/account" className={s.identity} onClick={() => menu.current?.close()}>
        <Photo src={m.photo} name={m.name} className="size-11 shrink-0 rounded-full" />
        <div className="min-w-0">
          <div className="truncate text-sm font-extrabold">{m.name}</div>
          <div className="mt-1 truncate text-xs font-bold text-blue">View profile</div>
        </div>
        <CaretRightIcon size={15} weight="bold" aria-hidden />
      </Link>
      {items.map(([href, label, Icon]) => (
        <div key={href}>
          {href === "/events" && <p className={s.group}>Explore</p>}
          {href === "/account" && <p className={s.group}>Account</p>}
          <Link href={href} onClick={() => menu.current?.close()}
            aria-current={active(href) ? "page" : undefined}
            className={s.railItem}>
            <Icon size={21} weight={active(href) ? "fill" : "regular"} aria-hidden />
            {label}
          </Link>
        </div>
      ))}
      <form action="/auth/signout" method="post">
        <button className={s.railItem}><SignOutIcon size={21} aria-hidden />Sign out</button>
      </form>
    </>
  );
  return (
    <div className={`member min-h-dvh text-ink ${s.shell}`} data-theme={dark ? "dark" : "light"}
      data-home={path === "/home" || undefined} data-compact={compact || undefined}>
      <a href="#member-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-5 focus:py-3">
        Skip to content
      </a>
      <header className={s.mast}>
        <div className={s.toolbar}>
          <button className={s.menuButton} aria-label="Open navigation" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
            <ListIcon size={23} weight="bold" />
          </button>
          <Logo href="/home" light={dark} className={s.brand} />
          <Link href="/account/edit" className={s.place} aria-label={"Edit location, " + m.city + ", " + m.state}>
            <MapPinIcon size={18} weight="fill" />
            <span className="truncate">{m.city}, {m.state}</span>
          </Link>
          <Link href="/pricing" className={s.tier}>
            <CrownSimpleIcon weight="fill" size={18} />
            {m.tier === "free" ? "Upgrade" : m.tier.toUpperCase()}
          </Link>
          <Link href="/pricing#coins" aria-label={m.coins + " coins, shop"} className={s.coins}>
            <CoinIcon className="size-5 shrink-0" />
            <span className="truncate">{m.coins}</span>
          </Link>
          <button className={s.theme} aria-label={dark ? "Day mode" : "Night mode"} onClick={toggle}>
            {dark ? <SunIcon size={21} /> : <MoonIcon size={21} />}
          </button>
          <NotificationsBell />
          <Link href="/account" className="hidden rounded-full sm:block" aria-label="Open my profile">
            <Photo src={m.photo} name={m.name} className="size-10 rounded-full ring-2 ring-ice" />
          </Link>
        </div>
      </header>
      <div className={`member-page mx-auto grid grid-cols-[minmax(0,1fr)] ${s.page}`}>
        <aside className={s.rail}>
          <nav aria-label="Member pages">{links}</nav>
        </aside>
        <main id="member-content" tabIndex={-1} className="min-w-0 px-4 pt-5 pb-28 outline-none sm:px-7 sm:pt-7 lg:p-0 lg:pb-9">
          <MemberTheme.Provider value={{ dark, toggle }}>{children}</MemberTheme.Provider>
        </main>
      </div>
      <dialog
        ref={menu}
        aria-label="Member navigation"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-dvh w-72 rounded-r-[1.75rem] overflow-y-auto overscroll-contain bg-white p-5 pt-[max(20px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] pl-[max(20px,env(safe-area-inset-left))] text-ink backdrop:bg-black/40"
      >
        <div className="mb-4 flex items-center justify-between">
          <Logo href="/home" light={dark} />
          <button className="grid size-11 place-items-center" aria-label="Close navigation" onClick={() => menu.current?.close()}>
            <XIcon size={22} />
          </button>
        </div>
        <nav>{links}</nav>
      </dialog>
      {!detail && <nav
        aria-label="Member shortcuts"
        className={s.dock}
      >
        {shortcuts.map(([href, label, Icon]) => {
          const selected = active(href) || (href === "/account" && active("/settings"));
          return (
          <Link
            key={href}
            href={href}
            aria-current={selected ? "page" : undefined}
            className={
              "flex min-h-12 flex-1 flex-col items-center gap-1 rounded-xl py-1 text-[11px] leading-4 transition-colors active:text-blue " +
              (selected ? "font-extrabold text-blue" : "font-semibold text-steel")
            }
          >
            {href === "/discover" ? (
              <span className="bg-blue-gradient -mt-7 grid size-[54px] place-items-center rounded-full border-[3px] border-white text-white shadow-[0_7px_18px_-5px_rgb(30_94_255/0.55)]">
                <Icon size={27} className="-rotate-12" weight={selected ? "fill" : "bold"} aria-hidden />
              </span>
            ) : (
              <Icon size={23} className="h-6" weight={selected ? "fill" : "regular"} aria-hidden />
            )}
            {label}
          </Link>
          );
        })}
      </nav>}
    </div>
  );
}
