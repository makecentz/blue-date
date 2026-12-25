import Link from "next/link";
import { DotsThreeIcon, LockKeyIcon, MicrophoneIcon, PlusIcon, StarIcon } from "@phosphor-icons/react/ssr";
import { Photo } from "@/components/ui";
import { MemberHeader, primaryLink, roundLink, sectionTitle, softPanel } from "../MemberUI";
import { createServiceClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/session";
import { mediaLabels } from "@/lib/profile-details";
import { signedMedia } from "@/lib/profile-media";
import { enabled } from "@/lib/ai-controls";
import { ProfileMedia } from "@/components/ProfileMedia";
import { shareAlbum, removeMedia } from "../profile-actions";
import Upload from "./Upload";

export const metadata = { title: "Media library" };

const tabs = { photo: "Photos", video: "Video", private: "Private" } as const;

export default async function MediaPage({ searchParams }: PageProps<"/account/media">) {
  const { supabase, profile } = await requireMember();
  const { tab, add } = await searchParams;
  const kind = tab === "private" || tab === "video" ? tab : "photo";
  const preview = process.env.NODE_ENV === "development" && !process.env.SUPABASE_SERVICE_ROLE_KEY;
  const db = preview ? null : createServiceClient();
  const items = db ? (await db.from("blue_date_profile_media").select("*").eq("member", profile.id)
    .order("created_at", { ascending: false }).throwOnError()).data : [];
  const media = await Promise.all(
    items.filter((item) => item.kind === kind || (item.kind === "voice" && kind === "photo")).map(signedMedia),
  );
  const [access, matches] = db && kind === "private" ? await Promise.all([
    db.from("blue_date_album_access").select("match_id").eq("member", profile.id).throwOnError().then((r) => r.data),
    supabase.from("matches").select("id,user_a,user_b").or("user_a.eq." + profile.id + ",user_b.eq." + profile.id)
      .throwOnError().then((r) => r.data),
  ]) : [[], []];
  const ids = matches.map((m) => m.user_a === profile.id ? m.user_b : m.user_a);
  const { data: members } = ids.length
    ? await supabase.from("public_profiles").select("id,display_name").in("id", ids)
    : { data: [] };
  const uploadLink = "/account/media?tab=" + kind + "&add=1#upload";
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <MemberHeader title="Media library" action={
        <Link href={uploadLink} className={roundLink} aria-label="Add media"><PlusIcon size={21} weight="bold" /></Link>
      } />
      <nav className="flex gap-1 rounded-[18px] bg-ice p-1" aria-label="Media type">
        {Object.entries(tabs).map(([key, title]) => (
          <Link key={key} aria-current={key === kind ? "page" : undefined} href={"/account/media?tab=" + key}
            className={"flex min-h-11 flex-1 items-center justify-center rounded-[14px] text-sm font-extrabold " +
              (key === kind ? "bg-white text-blue shadow-soft" : "text-steel hover:text-blue")}>
            {title}
          </Link>
        ))}
      </nav>
      {kind === "photo" && (
        <section aria-label="Profile photos" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {profile.photos.map((url, index) => (
            <Link key={url} href="/account/edit#Photos" aria-label={"Manage photo " + (index + 1)} className="relative aspect-square overflow-hidden rounded-[21px] shadow-card">
              <Photo src={url} name={profile.display_name} className="size-full" />
              <span className="absolute top-2.5 right-2.5 grid size-9 place-items-center rounded-full bg-black/30 text-white ring-1 ring-white/35 backdrop-blur">
                <DotsThreeIcon size={22} weight="bold" />
              </span>
              {!index && <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full bg-[#fff] px-3 py-2 text-xs font-extrabold text-[#1555ef]">
                <StarIcon size={15} weight="bold" /> Primary
              </span>}
            </Link>
          ))}
          {profile.photos.length < 9 && (
            <Link className="flex aspect-square flex-col items-center justify-center gap-2 rounded-[21px] border-2 border-dashed border-blue/30 bg-ice text-sm font-bold text-blue" href={uploadLink}>
              <PlusIcon size={25} weight="bold" /> Add photo
            </Link>
          )}
        </section>
      )}
      {media.length > 0 && (
        <section className="grid items-start gap-4 sm:grid-cols-2">
          {media.map((item) => (
            <article key={item.id} className={softPanel + " min-w-0 space-y-3 p-4"}>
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

      {kind === "photo" && !media.some((item) => item.kind === "voice") && (
        <section>
          <h2 className={sectionTitle + " mb-3"}>Voice introduction</h2>
          <Link href="/account/media?tab=photo&add=voice#upload" className={softPanel + " flex items-center gap-3 p-4 text-sm font-bold"}>
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blue text-white">
              <MicrophoneIcon size={21} weight="fill" />
            </span>
            <span>{preview ? "Preview a voice introduction" : "Add your voice introduction"}</span>
          </Link>
        </section>
      )}
      {kind === "video" && !media.length && !preview && (
        <p className={softPanel + " p-5 text-sm text-steel"}>No introduction yet. Add a short video to help people get to know you.</p>
      )}
      {kind === "private" && !preview && <section className={softPanel + " space-y-4 p-5"}>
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

      </section>}
      <p className="flex items-start gap-3 rounded-[17px] bg-ice p-4 text-sm font-medium text-navy">
        <LockKeyIcon size={22} className="shrink-0 text-blue" weight="duotone" />
        Private photos are shared only with matches you choose.
      </p>
      {preview && !add && <p className="text-sm text-steel">Only public photos are loaded here. Preview files on your device or open Blue Date Beta to publish media.</p>}
      <section id="upload" className="scroll-mt-24">
        {add ? (
          <div className={softPanel + " space-y-4 p-5"}>
            <h2 className={sectionTitle}>Add media</h2>
            <p className="text-sm text-steel">
              {preview
                ? "Preview a file on this device. Nothing is uploaded here. Open Blue Date Beta to submit media for review."
                : "Moderators review all uploads, including private photos. Approved profile photos have public links. Approved introductions appear on your profile."}
            </p>
            <Upload
              key={kind + add}
              initialKind={kind === "photo" && add === "voice" ? "voice" : kind}
              previewOnly={preview}
              screening={!preview && await enabled("photo")}
              member={profile.id}
              used={{
                photo: profile.photos.length + items.filter((m) => m.kind === "photo").length,
                private: items.filter((m) => m.kind === "private").length,
                video: items.filter((m) => m.kind === "video").length,
                voice: items.filter((m) => m.kind === "voice").length,
              }}
            />
          </div>
        ) : <Link className={primaryLink + " min-h-14 w-full"} href={uploadLink}>Add media <PlusIcon size={18} weight="bold" /></Link>}
      </section>
      <Link className="block py-2 text-center text-sm font-bold text-blue" href="/account/edit#Photos">
        Manage your {profile.photos.length} of 9 profile photos
      </Link>
    </div>
  );
}
