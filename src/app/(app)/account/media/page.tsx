import Link from "next/link";
import { createServiceClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/session";
import { mediaLabels } from "@/lib/profile-details";
import { signedMedia } from "@/lib/profile-media";
import { enabled } from "@/lib/ai-controls";
import { ProfileMedia } from "@/components/ProfileMedia";
import { shareAlbum, removeMedia } from "../profile-actions";
import Upload from "./Upload";

export const metadata = { title: "Media library" };

export default async function MediaPage() {
  const { supabase, profile } = await requireMember();
  const db = createServiceClient();
  const [{ data: items }, { data: access }, { data: matches }] = await Promise.all([
    db
      .from("blue_date_profile_media")
      .select("*")
      .eq("member", profile.id)
      .order("created_at", { ascending: false })
      .throwOnError(),
    db.from("blue_date_album_access").select("match_id").eq("member", profile.id).throwOnError(),
    supabase
      .from("matches")
      .select("id,user_a,user_b")
      .or("user_a.eq." + profile.id + ",user_b.eq." + profile.id)
      .throwOnError(),
  ]);
  const media = await Promise.all(items.map(signedMedia));
  const ids = matches.map((m) => (m.user_a === profile.id ? m.user_b : m.user_a));
  const { data: members } = ids.length
    ? await supabase.from("public_profiles").select("id,display_name").in("id", ids)
    : { data: [] };
  return (
    <div className="space-y-6">
      <Link href="/account" className="text-sm font-semibold text-blue">
        Back to account
      </Link>
      <h1 className="text-3xl font-extrabold tracking-tight">Media library</h1>
      <div className="grid items-start gap-6 xl:grid-cols-[1.15fr_1fr]">
        <section className="space-y-4 rounded-3xl border border-line bg-white p-5 sm:p-7">
          <h2 className="text-xl font-bold">Add to your profile</h2>
          <p className="text-sm text-steel">
            Our moderators review every upload, including private photos. Approved profile photos have public
            links. Approved introductions appear on your profile.
          </p>
          <Upload
            screening={await enabled("photo")}
            member={profile.id}
            used={{
              photo: profile.photos.length + media.filter((m) => m.kind === "photo").length,
              private: media.filter((m) => m.kind === "private").length,
              video: media.filter((m) => m.kind === "video").length,
              voice: media.filter((m) => m.kind === "voice").length,
            }}
          />
          <Link className="block text-sm font-bold text-blue" href="/account/edit#Photos">
            Manage your {profile.photos.length} of 9 profile photos
          </Link>
        </section>
        <section className="space-y-4 rounded-3xl border border-line bg-white p-5 sm:p-7">
          <h2 className="text-xl font-bold">Private album</h2>
          <p className="text-sm text-steel">
            Share all current and future private photos with selected matches. They may save a copy. Shared links
            expire within ten minutes of revoking access.
          </p>
          {matches.length === 0 && (
            <p className="text-sm font-semibold">You can share photos once you have a match.</p>
          )}
          {matches.map((match, i) => {
            const allowed = access.some((a) => a.match_id === match.id);
            const member = members?.find((m) => m.id === ids[i]);
            if (!member && !allowed) return null;
            return (
              <form
                key={match.id}
                action={shareAlbum}
                className="flex items-center justify-between gap-3 border-t border-line pt-3 text-sm"
              >
                <input type="hidden" name="match" value={match.id} />
                <span className="break-all font-bold">{member?.display_name ?? "Unavailable match"}</span>
                <button name="share" value={allowed ? "no" : "yes"} className="shrink-0 font-semibold text-blue">
                  {allowed ? "Revoke access" : "Share album"}
                </button>
              </form>
            );
          })}
        </section>
      </div>
      {media.length > 0 && (
        <section className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {media.map((item) => (
            <article key={item.id} className="min-w-0 space-y-3 rounded-3xl border border-line bg-white p-5">
              <h2 className="font-bold">{mediaLabels[item.kind]}</h2>
              <ProfileMedia item={item} />
              <p className="text-sm capitalize text-steel">{item.status}</p>
              <details className="text-sm">
                <summary className="cursor-pointer font-semibold text-red-600">Remove file</summary>
                <form action={removeMedia}>
                  <input type="hidden" name="item" value={item.id} />
                  <button className="py-2 font-bold">Confirm removal</button>
                </form>
              </details>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
