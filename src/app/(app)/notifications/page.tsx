import Link from "next/link";
import { GearIcon } from "@phosphor-icons/react/ssr";
import { NotificationCenter } from "@/components/NotificationsBell";
import { requireMember } from "@/lib/session";
import type { Feed } from "./model";

export const metadata = { title: "Notifications" };

export default async function Notifications() {
  const { supabase } = await requireMember();
  const { data, error } = await supabase.rpc("blue_date_notifications");
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Notifications</h1>
        <Link
          href="/settings#alerts"
          className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-bold"
        >
          <GearIcon size={18} /> Preferences
        </Link>
      </header>
      <div className="overflow-hidden rounded-3xl border border-line bg-white">
        {data && !error ? (
          <NotificationCenter initial={data as Feed} />
        ) : (
          <p className="p-6" role="alert">
            Your activity couldn’t load. Try again later.
          </p>
        )}
      </div>
      <p className="text-xs text-steel">
        Up to 100 updates from the past 30 days. We show the latest incoming message in each conversation and the
        latest visit from each viewer.
      </p>
    </div>
  );
}
