"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BoltIcon, CoinIcon, EyeIcon, StarIcon } from "@/components/ui";
import { COIN_ACTIONS } from "@/lib/plans";
import { buyTimedAction } from "../actions";

const ITEMS = [
  { key: "boost_30m", label: "Boost", sub: "30 minutes nearby", Icon: BoltIcon },
  { key: "spotlight_1h", label: "Spotlight", sub: "1 hour featured", Icon: StarIcon },
  { key: "incognito_24h", label: "Incognito", sub: "24 hours unseen", Icon: EyeIcon },
] as const;

const card = "min-w-0 rounded-3xl bg-white px-1 py-3 text-center shadow-soft ring-1 ring-line transition hover:ring-blue active:scale-95";

export function CoinShop({ coins }: { coins: number }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {ITEMS.map(({ key, label, sub, Icon }) => {
          const cost = Number(COIN_ACTIONS.find((a) => a.key === key)!.cost);
          const content = (
            <>
              <span className="bg-blue-gradient mx-auto grid size-10 place-items-center rounded-full text-white">
                <Icon className="size-5" />
              </span>
              <span className="mt-2 block text-[13px] font-extrabold">{label}</span>
              <span className="block text-[11px] text-steel">{sub}</span>
              <span className="mt-1 flex items-center justify-center gap-1 text-xs font-extrabold">
                <CoinIcon className="size-3.5" />{cost}
              </span>
            </>
          );
          if (key === "boost_30m") return <Link key={key} href="/account/boost" className={card}>{content}</Link>;
          return (
            <button
              key={key}
              disabled={pending}
              className={card}
              onClick={() => {
                if (coins < cost) return setMsg("You need more coins.");
                if (!window.confirm(`Spend ${cost} coins on ${label}?`)) return;
                start(async () => {
                  try {
                    const res = await buyTimedAction(key);
                    setMsg(res.ok ? `${label} is on.` : res.error);
                    router.refresh();
                  } catch {
                    setMsg("Couldn't confirm the purchase. Check your balance before trying again.");
                  }
                });
              }}
            >
              {content}
            </button>
          );
        })}
      </div>
      {msg && <p role="status" className="mt-3 text-center text-sm font-semibold text-blue">{msg}</p>}
    </div>
  );
}
