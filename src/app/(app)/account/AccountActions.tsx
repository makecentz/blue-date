"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BoltIcon, CoinIcon, EyeIcon, StarIcon } from "@/components/ui";
import { buyTimedAction } from "../actions";

const ITEMS = [
  { key: "boost_30m", label: "Boost", sub: "30 minutes at the top", cost: 3, Icon: BoltIcon },
  { key: "spotlight_1h", label: "Spotlight", sub: "1 hour featured", cost: 5, Icon: StarIcon },
  { key: "incognito_24h", label: "Incognito", sub: "24 hours unseen", cost: 2, Icon: EyeIcon },
] as const;

export function CoinShop({ coins }: { coins: number }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <div className="grid grid-cols-3 gap-3">
        {ITEMS.map(({ key, label, sub, cost, Icon }) => (
          <button
            key={key}
            disabled={pending}
            onClick={() =>
              start(async () => {
                if (coins < cost) return setMsg("You need more coins.");
                const res = await buyTimedAction(key);
                setMsg(res.ok ? `${label} is on.` : res.error);
                router.refresh();
              })
            }
            className="rounded-3xl bg-white p-3 text-center shadow-soft ring-1 ring-line transition hover:ring-blue active:scale-95"
          >
            <span className="bg-blue-gradient mx-auto grid size-10 place-items-center rounded-full text-white">
              <Icon className="size-5" />
            </span>
            <p className="mt-2 text-sm font-extrabold">{label}</p>
            <p className="text-[11px] text-steel">{sub}</p>
            <p className="mt-1 flex items-center justify-center gap-1 text-xs font-extrabold">
              <CoinIcon className="size-3.5" />
              {cost}
            </p>
          </button>
        ))}
      </div>
      {msg && <p className="mt-3 text-center text-sm font-semibold text-blue">{msg}</p>}
    </div>
  );
}
