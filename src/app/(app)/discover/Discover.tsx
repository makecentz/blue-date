import Link from "next/link";
import { MapPinIcon } from "@phosphor-icons/react/ssr";
import { lookupByName } from "zipcodes";
import { isPaid, requireMember, type PublicProfile } from "@/lib/session";
import { completion, type Details } from "@/lib/profile-details";
import { explain, type Person, type SearchPreset } from "@/lib/discovery";
import { nowMs, US_STATES } from "@/lib/plans";
import { Explore } from "./Explore";
import { SidePanel } from "./SidePanel";

function center(city: string, state: string) {
  const codes = lookupByName(city.trim(), state);
  if (!codes.length) return null;
  const average = (key: "latitude" | "longitude") =>
    ((codes.reduce((sum, z) => sum + z[key], 0) / codes.length) * Math.PI) / 180;
  return { lat: average("latitude"), lon: average("longitude") };
}
function miles(a: ReturnType<typeof center>, b: ReturnType<typeof center>) {
  if (!a || !b) return null;
  const h =
    Math.sin((b.lat - a.lat) / 2) ** 2 + Math.cos(a.lat) * Math.cos(b.lat) * Math.sin((b.lon - a.lon) / 2) ** 2;
  return Math.round(7918 * Math.asin(Math.min(1, Math.sqrt(h))));
}

export async function Discover({
  query = {},
  saved = false,
}: {
  query?: Record<string, string | string[] | undefined>;
  saved?: boolean;
}) {
  const { supabase: db, profile: me } = await requireMember();
  const paid = isPaid(me),
    now = nowMs();
  const city = paid && typeof query.city === "string" ? query.city.trim().slice(0, 80) : "";
  const state = typeof query.state === "string" && US_STATES.includes(query.state) ? query.state : "";
  const travel = !!city && !!state;
  const origin = center(travel ? city : me.city, travel ? state : me.state);
  const [candidates, stars, times, activity, own, searches, inbox, likers, viewers, myDetails, history] =
    await Promise.all([
      db.rpc("blue_date_discover", { saved }).limit(1000).throwOnError(),
      db
        .from("blue_date_favorites")
        .select("target_id")
        .eq("member_id", me.id)
        .order("created_at", { ascending: false })
        .throwOnError(),
      db.rpc("shared_times").throwOnError(),
      db.rpc("blue_date_activity").throwOnError(),
      db.from("blue_date_presence").select("available_until").eq("member_id", me.id).maybeSingle(),
      db.from("blue_date_searches").select("name,filters").eq("member_id", me.id).order("name"),
      db.rpc("blue_date_inbox"),
      db.rpc("get_likers"),
      db.rpc("get_viewers"),
      db.from("blue_date_profile_details").select("*").eq("user_id", me.id).maybeSingle<Details>(),
      db.rpc("blue_date_has_pass").throwOnError(),
    ]);
  const favorites = new Set(stars.data.map((r) => r.target_id as string));
  const shared = new Map((times.data as { member: string; slots: string[] }[]).map((r) => [r.member, r.slots]));
  const statuses = new Map(
    (activity.data as { member_id: string; online: boolean; recent: boolean; available: boolean }[]).map((r) => [
      r.member_id,
      r,
    ]),
  );
  const visible = candidates.data as (PublicProfile & { created_at: string })[];
  const threads = (
    (inbox.data ?? []) as {
      match_id: string;
      partner: string;
      archived: boolean;
      matched_at: string;
      last_at: string | null;
    }[]
  )
    .filter((t) => !t.archived)
    .sort((a, b) => Date.parse(b.last_at ?? b.matched_at) - Date.parse(a.last_at ?? a.matched_at))
    .slice(0, 4);
  const chatProfiles = threads.length
    ? ((
        await db
          .from("public_profiles")
          .select("id,display_name,photos")
          .in(
            "id",
            threads.map((t) => t.partner),
          )
      ).data ?? [])
    : [];
  const contacts = threads
    .flatMap((t) => {
      const p = chatProfiles.find((p) => p.id === t.partner);
      return p ? [{ id: t.match_id, name: p.display_name, photo: p.photos[0] }] : [];
    })
    .slice(0, 4);
  const ids = visible.map((p) => p.id);
  const groups = await Promise.all(
    Array.from({ length: Math.ceil(ids.length / 90) }, (_, i) =>
      db
        .from("blue_date_profile_details")
        .select("*")
        .in("user_id", ids.slice(i * 90, i * 90 + 90))
        .throwOnError(),
    ),
  );
  const details = new Map((groups.flatMap((g) => g.data) as Details[]).map((d) => [d.user_id, d]));
  const mine = myDetails.data?.interests ?? [];
  const list: Person[] = visible.map((p) => {
    const slots = shared.get(p.id) ?? [],
      d = details.get(p.id) ?? null,
      status = statuses.get(p.id);
    return {
      ...p,
      details: d,
      distance: miles(origin, center(p.city, p.state)),
      shared: slots,
      online: !!status?.online,
      available: !!status?.available,
      recent: !!status?.recent,
      fresh: now - Date.parse(p.created_at) < 7 * 86400000,
      favorite: favorites.has(p.id),
      ...explain(me, p, slots, mine, d?.interests ?? []),
    };
  });
  const from = travel ? city + ", " + state : me.city + ", " + me.state;
  const busy = !!(me.incognito_until && Date.parse(me.incognito_until) > now) || me.tier === "vip";
  return (
    <div className="@container">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-6 sm:gap-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5 max-sm:w-full max-sm:justify-between">
          <h1 className="text-[1.8rem] font-extrabold tracking-[-.045em] sm:text-[2.4rem]">
            {saved ? "Favorites" : "Discover"}
          </h1>
          <p className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-ice px-3 py-2 text-xs font-bold break-words text-blue sm:text-sm">
            {!saved && <MapPinIcon weight="fill" size={16} className="shrink-0" />}
            {saved
              ? "Only you can see who you save."
              : travel
                ? "Exploring from " + from
                : <span className="min-w-0 truncate">{from}</span>}
          </p>
        </div>
        {travel && (
          <Link className="text-sm font-bold text-blue" href="/discover">
            Return to my city
          </Link>
        )}
      </div>
      <div className="grid items-start gap-6 @5xl:grid-cols-[minmax(0,1fr)_270px]">
        <Explore
          key={from}
          profiles={list}
          me={{
            id: me.id,
            name: me.display_name,
            photo: me.photos[0],
            coins: me.coins,
            paid,
            mine,
            genders: me.interested_in,
          }}
          travel={travel}
          locationKnown={!!origin}
          saved={saved}
          presets={(searches.data ?? []) as SearchPreset[]}
          hasPass={!!history.data}
        />
        <SidePanel
          progress={completion(me, myDetails.data)}
          contacts={contacts}
          likes={likers.data?.length ?? 0}
          views={viewers.data?.length ?? 0}
          available={Date.parse(own.data?.available_until ?? "") > now}
          hidden={busy}
        />
      </div>
    </div>
  );
}
