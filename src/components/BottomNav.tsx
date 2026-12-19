"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatIcon, CompassIcon, EyeIcon, HeartIcon, UserIcon } from "./ui";

const tabs = [
  { href: "/discover", label: "Discover", Icon: CompassIcon },
  { href: "/likes", label: "Likes", Icon: HeartIcon },
  { href: "/viewed", label: "Viewed you", Icon: EyeIcon, center: true },
  { href: "/matches", label: "Chats", Icon: ChatIcon },
  { href: "/account", label: "Me", Icon: UserIcon },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-4 pb-[max(env(safe-area-inset-bottom),12px)]">
      <ul className="flex items-center justify-between rounded-full bg-white px-3 py-2 shadow-card ring-1 ring-line">
        {tabs.map(({ href, label, Icon, center }) => {
          const active = path === href || path.startsWith(href + "/");
          if (center)
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-label={label}
                  className={`-mt-8 grid size-16 place-items-center rounded-full text-white shadow-[0_12px_24px_-8px_rgb(30_94_255/0.9)] ring-4 ring-mist transition active:scale-95 ${
                    active ? "bg-navy" : "bg-blue-gradient"
                  }`}
                >
                  <Icon className="size-7" />
                </Link>
              </li>
            );
          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] font-bold transition ${
                  active ? "text-blue" : "text-steel hover:text-navy"
                }`}
              >
                <Icon className="size-6" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
