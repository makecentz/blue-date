import Link from "next/link";
import { SlidersHorizontalIcon } from "@phosphor-icons/react/ssr";
import { requireMember, type PublicProfile } from "@/lib/session";
import { MemberHeader, roundLink } from "../account/MemberUI";
import { Discover } from "../discover/Discover";
import { FavoriteGallery } from "./FavoriteGallery";

export const metadata = { title: "Favorites" };

export default async function Favorites({ searchParams }: PageProps<"/favorites">) {
  const query = await searchParams;
  if (query.view === "filters") {
    return (
      <div className="space-y-4">
        <MemberHeader back="/favorites" backLabel="Back to favorites" title="Search favorites" />
        <Discover saved query={query} />
      </div>
    );
  }
  const { supabase } = await requireMember();
  const [saved, times] = await Promise.all([
    supabase.rpc("blue_date_discover", { saved: true }).limit(1000).throwOnError(),
    supabase.rpc("shared_times").throwOnError(),
  ]);
  const shared = new Map((times.data as { member: string; slots: string[] }[]).map((r) => [r.member, r.slots[0]]));
  const people = (saved.data as PublicProfile[]).map((p) => ({
    id: p.id,
    name: p.display_name,
    age: p.age,
    photo: p.photos[0],
    verified: p.id_verified,
    caption: shared.get(p.id) || [p.city, p.state].filter(Boolean).join(", "),
  }));
  return (
    <div className="space-y-4 sm:space-y-6">
      <MemberHeader title="Favorites" action={
        <Link href="/favorites?view=filters" className={roundLink} aria-label="Filter favorites">
          <SlidersHorizontalIcon size={20} />
        </Link>
      } />
      <p className="text-sm text-steel">Your saved profiles are private.</p>
      <FavoriteGallery people={people} />
    </div>
  );
}
