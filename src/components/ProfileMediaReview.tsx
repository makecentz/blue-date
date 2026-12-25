import { revalidatePath } from "next/cache";
import { getStaffSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { mediaLabels, publicPhoto } from "@/lib/profile-details";
import { isStagedPhoto, publishPhotos, signedMedia } from "@/lib/profile-media";
import { ProfileMedia } from "./ProfileMedia";
import { reviewHints } from "@/lib/photo-screening";

async function review(form: FormData) {
  "use server";
  const { staff, needsMfa } = await getStaffSession();
  if (!staff || needsMfa || !["owner", "moderator"].includes(staff.staff_role)) throw new Error("Access denied");
  const db = createServiceClient();
  const { data: item } = await db
    .from("blue_date_profile_media")
    .select("*")
    .eq("id", String(form.get("id")))
    .eq("status", "pending")
    .maybeSingle();
  if (!item) return;
  const approved = form.get("decision") === "approve";
  await db
    .from("staff_log")
    .insert({
      actor: staff.id,
      target: item.member,
      operation: "reviewMedia",
      note: (approved ? "Approve " : "Reject ") + item.id,
    })
    .throwOnError();
  const commit = async (photoUrl: string | null) => {
    await db
      .rpc("blue_date_moderate_media", {
        item: item.id,
        approved,
        photo_url: photoUrl,
      })
      .throwOnError();
  };
  if (approved && item.kind === "photo" && isStagedPhoto(item.member, item.path, "review")) {
    await publishPhotos(item.member, [item.path], "review", ([url]) => commit(url));
  } else {
    await commit(approved && item.kind === "photo" ? publicPhoto(item.path) : null);
  }
  revalidatePath("/admin");
}

export async function ProfileMediaReview() {
  const { staff, needsMfa } = await getStaffSession();
  if (!staff || needsMfa || !["owner", "moderator"].includes(staff.staff_role)) return null;
  const { data: items, error } = await createServiceClient()
    .from("blue_date_profile_media")
    .select("*")
    .eq("status", "pending")
    .order("created_at")
    .limit(32);
  if (error) return <p>Media review is currently unavailable.</p>;
  const [media, hints] = await Promise.all([
    Promise.all(items.map(signedMedia)),
    reviewHints(items.filter((item) => item.kind === "photo").map((item) => item.path)),
  ]);
  return (
    <section>
      <h2 className="mb-3 text-lg font-extrabold">Profile media for review ({items.length})</h2>
      <p className="mb-4 text-sm text-steel">
        Review every image, including application photos. Optional AI checks can miss content or flag it in error.
        A missing flag can also mean a photo was never checked.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {media.map((item, i) => (
          <form action={review} key={item.id} className="min-w-0 space-y-2 rounded-2xl bg-white p-4 text-sm">
            <input type="hidden" name="id" value={item.id} />
            <b>{mediaLabels[item.kind]}</b>
            <p className="break-all text-xs">{items[i].member}</p>
            {hints.get(items[i].path) === "flag" && (
              <p className="font-bold text-amber">Automated flag. Review closely.</p>
            )}
            {hints.get(items[i].path) === "manual" && (
              <p className="text-xs text-steel">Photo check unavailable. Complete a manual review.</p>
            )}
            <ProfileMedia item={item} />
            <button disabled={!item.url} name="decision" value="approve" className="mr-4 font-bold text-blue">
              Approve
            </button>
            <button name="decision" value="reject" className="font-bold text-red-600">
              Reject
            </button>
          </form>
        ))}
      </div>
    </section>
  );
}
