import Link from "next/link";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  BriefcaseIcon,
  CalendarBlankIcon,
  CaretLeftIcon,
  ClockIcon,
  HeartIcon,
  MapPinIcon,
  QuotesIcon,
  SealCheckIcon,
} from "@phosphor-icons/react/ssr";
import { VerifiedBadge, btn } from "@/components/ui";
import { ProfileMedia } from "@/components/ProfileMedia";
import { Favorite } from "@/components/Favorite";
import { GOALS, KIDS, SCHEDULES } from "@/lib/plans";
import { requireMember, type PublicProfile } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { fields, type Details } from "@/lib/profile-details";
import { signedMedia } from "@/lib/profile-media";
import { InterestProvider } from "./Interest";
import { ProfileActions } from "./ProfileActions";
import ProfileGallery, { ContentLike } from "./ProfileGallery";

async function vote(target: string, question: string[], form: FormData) {
  "use server";
  const { supabase } = await requireMember();
  await supabase.rpc("blue_date_vote", { target, answer: Number(form.get("answer")), question }).throwOnError();
  revalidatePath("/profile/" + target);
}

const panel = "min-w-0 rounded-[27px] border border-line bg-white p-5 shadow-card sm:p-6";
const heading = "mb-3 text-lg font-extrabold tracking-tight";

export default async function ProfilePage(props: PageProps<"/profile/[id]">) {
  const { id } = await props.params;
  const { supabase, profile: me } = await requireMember();
  const { data: visible } = await supabase.rpc("blue_date_can_view_profile", { target: id });
  if (!visible) notFound();
  const self = id === me.id;
  const [a, b] = [me.id, id].sort();
  // A local preview can show the authorized public profile without signing media or reading votes.
  const db = process.env.NODE_ENV === "development" && !process.env.SUPABASE_SERVICE_ROLE_KEY
    ? null
    : createServiceClient();
  const [
    { data: p },
    { data: match },
    { data: d },
    { data: shared },
    { data: mine },
    { data: fav },
    { data: items },
    priorLike,
  ] = await Promise.all([
    supabase.from("public_profiles").select("*").eq("id", id).maybeSingle<PublicProfile>(),
    supabase.from("matches").select("id").eq("user_a", a).eq("user_b", b).maybeSingle(),
    supabase.from("blue_date_profile_details").select("*").eq("user_id", id).maybeSingle<Details>(),
    supabase.rpc("shared_times").eq("member", id).maybeSingle<{ slots: string[] }>(),
    supabase
      .from("blue_date_profile_details")
      .select("interests")
      .eq("user_id", me.id)
      .maybeSingle<{ interests: string[] }>(),
    supabase
      .from("blue_date_favorites")
      .select("target_id")
      .eq("member_id", me.id)
      .eq("target_id", id)
      .maybeSingle(),
    db
      ? db.from("blue_date_profile_media").select("*").eq("member", id).eq("status", "approved")
      : { data: [] },
    supabase
      .from("likes")
      .select("kind")
      .eq("liker", me.id)
      .eq("likee", id)
      .in("kind", ["like", "super"])
      .maybeSingle()
      .throwOnError(),
  ]);
  if (!p) notFound();
  const { data: grant } = db && match
    ? await db
        .from("blue_date_album_access")
        .select("match_id")
        .eq("member", id)
        .eq("match_id", match.id)
        .maybeSingle()
    : { data: null };
  const media = await Promise.all(
    (items ?? []).filter((item) => item.kind !== "private" || grant).map(signedMedia),
  );
  const albums = media.filter((x) => x.kind === "private");
  const intros = media.filter((x) => x.kind !== "private");
  const counts = db && d?.poll.length
    ? await Promise.all(
        [1, 2].map(
          async (choice) =>
            (
              await db
                .from("blue_date_poll_votes")
                .select("voter", { head: true, count: "exact" })
                .eq("user_id", id)
                .eq("choice", choice)
            ).count ?? 0,
        ),
      )
    : [];
  const { data: choice } = db && counts.length
    ? await db.from("blue_date_poll_votes").select("choice").eq("user_id", id).eq("voter", me.id).maybeSingle()
    : { data: null };
  const likeId = self || match || priorLike.data ? undefined : id;
  const facts: [string, string][] = [];
  if (p.works_trade && p.trade)
    facts.push([
      "Trade",
      p.trade + (p.years_in_trade ? ", " + p.years_in_trade + " years" : "") + (p.union_member ? ", union" : ""),
    ]);
  if (p.wants_kids) facts.push(["Family plans", KIDS[p.wants_kids]]);
  if (d) {
    if (d.height_cm) facts.push(["Height", d.height_cm + " cm"]);
    if (d.languages.length) facts.push(["Languages", d.languages.join(", ")]);
    for (const key of Object.keys(fields) as (keyof typeof fields)[]) {
      if (key !== "occupation" && d[key]) facts.push([fields[key], d[key]]);
    }
  }
  const times = self ? me.availability : shared?.slots;
  return (
    <InterestProvider key={id} sent={!!priorLike.data}>
      <div className="@container">
        <Link
          href={self ? "/account" : "/discover"}
          className="mb-5 hidden lg:inline-flex items-center gap-2 text-sm font-bold text-blue"
        >
          <CaretLeftIcon size={15} />
          {self ? "Back to account" : "Back to Discover"}
        </Link>
        <div className="grid items-start gap-6 @3xl:grid-cols-[.9fr_1.1fr]">
          <div className="min-w-0">
            <ProfileGallery name={p.display_name} photos={p.photos} captions={d?.captions ?? {}} likeId={likeId}
              cover={
                <div className="lg:hidden">
                  <div className="absolute inset-x-4 top-3 flex items-start justify-between">
                    <Link href={self ? "/account" : "/discover"} aria-label={self ? "My account" : "Discover"} className="grid size-11 place-items-center rounded-full bg-black/35 text-white backdrop-blur-md">
                      <CaretLeftIcon size={21} weight="bold" />
                    </Link>
                    {!self && <Favorite id={id} initial={!!fav} />}
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-[#06122af5] via-[#071b3b80] to-transparent px-5 pt-20 pb-6 text-white">
                    <h1 className="flex items-center gap-1.5 text-3xl font-extrabold tracking-tight">
                      <span className="truncate">{p.display_name}, {p.age}</span>
                      {p.id_verified && <SealCheckIcon aria-label="Verified" size={23} weight="fill" className="shrink-0 text-sky-400" />}
                    </h1>
                    <p className="mt-1.5 flex items-center gap-1 truncate text-sm font-medium">
                      <MapPinIcon size={16} weight="fill" className="shrink-0" />
                      <span className="truncate">{p.city}, {p.state}{(d?.occupation || p.trade) && " · " + (d?.occupation || p.trade)}</span>
                    </p>
                  </div>
                </div>
              }
            />
          </div>
          <div className="min-w-0 break-words max-lg:flex max-lg:flex-col max-lg:gap-5 lg:space-y-5">
            <section className={panel + " member-wash"}>
              <div className="mb-3 hidden lg:flex items-start justify-between gap-2">
                <h1 className="min-w-0 text-4xl font-extrabold tracking-[-.045em]">
                  {p.display_name}, {p.age}
                </h1>
                {!self && <Favorite id={id} initial={!!fav} />}
              </div>
              <div className="flex flex-wrap gap-2">
                {p.id_verified && <span className="max-lg:hidden"><VerifiedBadge /></span>}
                {p.trade_verified && <VerifiedBadge trade />}
                {p.is_vip && (
                  <span className="rounded-full bg-amber px-2 py-0.5 text-[11px] font-extrabold text-ink">
                    VIP
                  </span>
                )}
              </div>
              <div className="grid gap-3 text-sm font-medium lg:mt-5">
                <p className="hidden lg:flex items-center gap-2">
                  <MapPinIcon size={19} className="shrink-0 text-blue" />
                  {p.city}, {p.state}
                </p>
                {(d?.occupation || p.trade) && (
                  <p className="hidden lg:flex items-center gap-2">
                  <BriefcaseIcon size={19} className="shrink-0 text-blue" />
                    {d?.occupation || p.trade}
                  </p>
                )}
                {p.schedule && (
                  <p className="flex items-center gap-2">
                    <ClockIcon size={19} className="shrink-0 text-blue" />
                    {SCHEDULES[p.schedule]}
                  </p>
                )}
                {p.relationship_goal && (
                  <p className="flex items-center gap-2">
                    <HeartIcon size={19} className="shrink-0 text-blue" />
                    {GOALS[p.relationship_goal]}
                  </p>
                )}
              </div>
              <div className="mt-4 border-t border-line pt-4">
                {self ? (
                  <Link href="/account/edit" className={btn.primary}>
                    Edit my profile
                  </Link>
                ) : (
                  <ProfileActions
                    id={id}
                    name={p.display_name}
                    photo={p.photos[0]}
                    me={{ name: me.display_name, photo: me.photos[0] }}
                    matchId={match?.id ?? null}
                  />
                )}
              </div>
            </section>
            {!!times?.length && (
              <section className="rounded-2xl bg-ice px-4 py-3 text-navy max-lg:-order-2">
                <h2 className="mb-1 flex items-center gap-2 font-extrabold">
                  <CalendarBlankIcon size={22} />
                  {self ? "My date availability" : "When you’re both free"}
                </h2>
                <p className="text-sm font-semibold">{times.join(" · ")}</p>
                {self && <p className="mt-2 text-sm">Members see only the times you share.</p>}
              </section>
            )}
            {(p.bio || d?.interests.length || intros.length > 0) && (
              <section className={panel + " max-lg:-order-1 max-lg:border-0 max-lg:bg-transparent max-lg:p-0"}>
                <h2 className={heading}>About me</h2>
                {p.bio && <p className="whitespace-pre-line leading-relaxed">{p.bio}</p>}
                {!!d?.interests.length && <h2 className="mt-5 text-lg font-extrabold tracking-tight">A few favorites</h2>}
                <div className="mt-2 flex flex-wrap gap-2">
                  {d?.interests.map((i) => (
                    <span
                      key={i}
                      className={
                        "rounded-full px-3 py-2 text-sm font-semibold " +
                        (!self && mine?.interests.includes(i) ? "bg-blue text-white" : "bg-ice text-navy")
                      }
                    >
                      {i}
                    </span>
                  ))}
                </div>
                {!self && d?.interests.some((i) => mine?.interests.includes(i)) && (
                  <p className="mt-2 text-xs text-steel">Shared interests are highlighted in blue.</p>
                )}
                {intros.map((item) => (
                  <div key={item.id} className="mt-4">
                    <ProfileMedia item={item} />
                  </div>
                ))}
              </section>
            )}
            {counts.length > 0 && d?.poll.length === 3 && (
              <section className={panel}>
                <h2 className={heading}>{d.poll[0]}</h2>
                <form action={vote.bind(null, id, d.poll)} className="space-y-2">
                  {d.poll.slice(1).map((v, i) => (
                    <button
                      key={i}
                      name="answer"
                      value={i + 1}
                      disabled={self}
                      aria-pressed={choice?.choice === i + 1}
                      className={
                        "flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-bold " +
                        (choice?.choice === i + 1
                          ? "border-blue bg-ice text-blue"
                          : "border-line enabled:hover:border-blue")
                      }
                    >
                      <span className="min-w-0">{v}</span>
                      <span className="shrink-0">
                        {counts[i]} {counts[i] === 1 ? "vote" : "votes"}
                      </span>
                    </button>
                  ))}
                </form>
              </section>
            )}
            {Object.entries(p.prompts ?? {}).map(([q, answer]) => (
              <section key={q} className={panel}>
                <QuotesIcon weight="fill" size={28} className="mb-3 text-blue" />
                <h2 className="text-sm font-bold text-steel">{q}</h2>
                <p className="mt-1 text-lg font-bold">{answer}</p>
                {likeId && <ContentLike id={likeId} subject={"“" + q + "”"} />}
              </section>
            ))}
            {facts.length > 0 && (
              <section className={panel}>
                <h2 className={heading}>More about me</h2>
                <dl className="divide-y divide-line text-sm">
                  {facts.map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[2fr_3fr] gap-4 py-3">
                      <dt className="text-steel">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            {albums.length > 0 && (
              <section className={panel}>
                <h2 className={heading}>Private album</h2>
                <p className="text-sm text-steel">Shared with you. Ask before saving any photos.</p>
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-bold text-blue">View shared photos</summary>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {albums.map((x) => (
                      <ProfileMedia key={x.id} item={x} />
                    ))}
                  </div>
                </details>
              </section>
            )}
          </div>
        </div>
      </div>
    </InterestProvider>
  );
}
