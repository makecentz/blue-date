import Link from "next/link";
import { MemberTitle } from "@/components/MemberTitle";
import { GearIcon } from "@phosphor-icons/react/ssr";
import { NotificationCenter } from "@/components/NotificationsBell";
import { requireMember } from "@/lib/session";
import type { Feed } from "./model";

export const metadata = { title: "Notifications" };

export default async function Notifications() {
  const { supabase } = await requireMember();
  const [{ data, error }, { data: matches }] = await Promise.all([
    supabase.rpc("blue_date_notifications"),
    supabase.rpc("blue_date_plan_matches"),
  ]);
  const photos: Record<string, string> = {};
  for (const match of matches ?? []) {
    if (match.photo) photos["/matches/" + match.mid] = match.photo;
  }
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <MemberTitle group="activity">Notifications</MemberTitle>
        <Link
          href="/settings#alerts"
          aria-label="Notification preferences"
          className="member-action inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line bg-white text-sm font-bold sm:px-4"
        >
          <GearIcon size={21} /> <span className="hidden sm:inline">Preferences</span>
        </Link>
      </header>
      <div className="min-w-0">
        {data && !error ? (
          <NotificationCenter initial={data as Feed} photos={photos} />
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
