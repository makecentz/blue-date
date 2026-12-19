import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ClockIcon, HardHatIcon, MapPinIcon, Photo, VerifiedBadge } from "@/components/ui";
import { GOALS, KIDS, SCHEDULES } from "@/lib/plans";
import { requireMember, type PublicProfile } from "@/lib/session";
import { ProfileActions } from "./ProfileActions";

export default async function ProfilePage(props: PageProps<"/profile/[id]">) {
  const { id } = await props.params;
  const { supabase, profile: me } = await requireMember();
  const { data } = await supabase.from("public_profiles").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const p = data as PublicProfile;
  const [a, b] = [me.id, p.id].sort();
  const { data: match } = await supabase.from("matches").select("id").eq("user_a", a).eq("user_b", b).maybeSingle();

  const facts = [
    p.trade && { icon: <HardHatIcon className="size-4" />, text: `${p.trade}${p.years_in_trade ? `, ${p.years_in_trade} years` : ""}${p.union_member ? ", union" : ""}` },
    p.schedule && { icon: <ClockIcon className="size-4" />, text: SCHEDULES[p.schedule] },
    { icon: <MapPinIcon className="size-4" />, text: `${p.city}, ${p.state}` },
  ].filter(Boolean) as { icon: React.ReactNode; text: string }[];

  return (
    <div className="-mx-5 -mt-3">
      <div className="relative">
        <Photo src={p.photos[0]} name={p.display_name} className="aspect-[4/5] w-full rounded-b-[2.5rem]" />
        <Link href="/discover" aria-label="Back" className="absolute top-4 left-4 grid size-11 place-items-center rounded-full bg-white/90 shadow-soft backdrop-blur">
          <ChevronLeft className="size-5" />
        </Link>
        <div className="bg-photo-fade absolute inset-x-0 bottom-0 rounded-b-[2.5rem] p-6 pt-24 text-white">
          <div className="flex flex-wrap gap-1.5">
            {p.id_verified && <VerifiedBadge />}
            {p.trade_verified && <VerifiedBadge trade />}
          </div>
          <h1 className="mt-2 text-3xl font-extrabold">{p.display_name}, {p.age}</h1>
        </div>
      </div>
      <div className="space-y-5 px-5 pt-6">
        <div className="flex flex-wrap gap-2">
          {facts.map((f) => (
            <span key={f.text} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-navy shadow-soft">
              <span className="text-blue">{f.icon}</span> {f.text}
            </span>
          ))}
          {p.relationship_goal && <span className="rounded-full bg-ice px-3 py-2 text-sm font-semibold text-navy">{GOALS[p.relationship_goal]}</span>}
          {p.wants_kids && <span className="rounded-full bg-ice px-3 py-2 text-sm font-semibold text-navy">{KIDS[p.wants_kids]}</span>}
        </div>
        {p.bio && (
          <section className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
            <h2 className="text-sm font-bold text-blue">About</h2>
            <p className="mt-1 whitespace-pre-line text-[15px]">{p.bio}</p>
          </section>
        )}
        {Object.entries(p.prompts ?? {}).map(([q, a]) => (
          <section key={q} className="rounded-[var(--radius-card)] bg-white p-5 shadow-soft">
            <h2 className="text-sm font-bold text-blue">{q}</h2>
            <p className="mt-1 text-lg font-semibold">{a}</p>
          </section>
        ))}
        {p.photos.slice(1).map((src) => (
          <Photo key={src} src={src} name={p.display_name} className="aspect-[4/5] w-full rounded-[var(--radius-card)]" />
        ))}
        <div className="pt-2">
          <ProfileActions id={p.id} name={p.display_name} photo={p.photos[0]} me={{ name: me.display_name, photo: me.photos[0] }} matchId={match?.id ?? null} />
        </div>
      </div>
    </div>
  );
}
