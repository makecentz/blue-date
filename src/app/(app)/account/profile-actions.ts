"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/session";
import { scheduleChecks } from "@/lib/photo-screening";
import { isStagedPhoto, mediaBucket } from "@/lib/profile-media";
import { createServiceClient } from "@/lib/supabase/server";
import { GOALS, KIDS, SCHEDULES, US_STATES } from "@/lib/plans";
import { fields, interests, mediaTypes, prompts, publicPhoto, slots, type MediaKind } from "@/lib/profile-details";

export async function editProfile(_: string, form: FormData): Promise<string> {
  const { profile } = await requireMember();
  const text = (k: string, max = 80) =>
    String(form.get(k) ?? "")
      .trim()
      .slice(0, max);
  const list = (k: string, valid: string[]) => [
    ...new Set(
      form
        .getAll(k)
        .map(String)
        .filter((x) => valid.includes(x)),
    ),
  ];
  const pick = (k: string, options: Record<string, string>) => (Object.hasOwn(options, text(k)) ? text(k) : null);
  const photos = list("photos", profile.photos).slice(0, 9);
  const display_name = text("display_name", 40),
    city = text("city", 60),
    state = text("state", 2);
  const interested_in = list("interested_in", ["man", "woman", "nonbinary"]);
  const poll = ["question", "a", "b"].map((k) => text(k)).filter(Boolean);
  const height_cm = Number(text("height_cm")) || null;
  if (display_name.length < 2 || !city || !US_STATES.includes(state) || !interested_in.length || !photos.length)
    return "Keep a name, city, state, photo and at least one dating preference.";
  if (poll.length && (poll.length !== 3 || poll[1] === poll[2]))
    return "Add a poll question and two different answers, or clear all three fields.";
  if (height_cm && (!Number.isInteger(height_cm) || height_cm < 90 || height_cm > 260))
    return "Enter your height in centimeters.";
  const { error } = await createServiceClient().rpc("blue_date_edit_profile", {
    member_id: profile.id,
    changes: {
      display_name,
      city,
      state,
      interested_in,
      photos,
      availability: list("slot", slots),
      bio: text("bio", 600) || null,
      schedule: pick("schedule", SCHEDULES),
      relationship_goal: pick("relationship_goal", GOALS),
      wants_kids: pick("wants_kids", KIDS),
      prompts: Object.fromEntries(prompts.map((p) => [p, text(p, 300)]).filter(([, v]) => v)),
    },
    details: {
      ...Object.fromEntries(Object.keys(fields).map((k) => [k, text(k) || null])),
      height_cm,
      interests: list("interests", interests),
      languages: [
        ...new Set(
          text("languages", 180)
            .split(",")
            .map((l) => l.trim())
            .filter(Boolean),
        ),
      ].slice(0, 10),
      captions: Object.fromEntries(photos.map((url) => [url, text(url, 120)])),
      poll,
    },
  });
  if (error) return "Your edits weren’t saved. Check the fields and try again.";
  const removed = profile.photos
    .filter((url) => !photos.includes(url) && url.startsWith(publicPhoto(profile.id + "/")))
    .map((url) => url.slice(publicPhoto("").length))
    .filter((path) => /^[\w-]+\/[\w-]+\.\w+$/.test(path));
  if (removed.length) await createServiceClient().storage.from("photos").remove(removed);
  revalidatePath("/", "layout");
  redirect("/account?saved=profile");
}

export async function discardUpload(path: string) {
  const { profile } = await requireMember();
  if (!path.startsWith(profile.id + "/") || !/^[a-f0-9-]{36}\/(media|review)-[a-f0-9-]{36}\.\w+$/.test(path))
    return;
  const db = createServiceClient();
  const { data, error } = await db.from("blue_date_profile_media").select("id").eq("path", path).maybeSingle();
  if (!data && !error) await db.storage.from("blue-date-profiles").remove([path]);
}

export async function submitMedia(kind: MediaKind, path: string, consent = false) {
  const { profile } = await requireMember();
  if (
    !Object.hasOwn(mediaTypes, kind) ||
    !path.startsWith(profile.id + "/") ||
    !/^[\w-]+\/[\w-]+\.\w+$/.test(path)
  )
    return "Choose a new file.";
  const db = createServiceClient();
  if (kind === "photo" ? !isStagedPhoto(profile.id, path, "review") : !path.startsWith(profile.id + "/media-")) {
    return "Please choose the file again.";
  }
  const bucket = "blue-date-profiles";
  const { data: result } = await db.storage.from(bucket).list(profile.id, { search: path.split("/")[1] });
  const object = result?.find((obj) => obj.name === path.split("/")[1]);
  if (
    !object ||
    !mediaTypes[kind].includes(object.metadata?.mimetype ?? "") ||
    (kind === "photo" && object.metadata?.mimetype !== "image/jpeg") ||
    !(Number(object.metadata?.size) <= (kind === "video" ? 25 : 5) * 1024 ** 2)
  )
    return "Check the file type and size.";
  const { count } = await db
    .from("blue_date_profile_media")
    .select("id", { head: true, count: "exact" })
    .eq("member", profile.id)
    .eq("kind", kind);
  if (count === null || count >= (kind === "photo" ? 9 - profile.photos.length : kind === "private" ? 6 : 1))
    return "Remove a file first or wait for a review.";
  const { error } = await db.from("blue_date_profile_media").insert({ member: profile.id, kind, path });
  if (error) return "Couldn’t add your upload to the review queue.";
  if (kind === "photo") scheduleChecks(consent, { member: profile.id, stage: "review", paths: [path] });
  revalidatePath("/account/media");
  return "";
}

export async function removeMedia(form: FormData) {
  const { profile } = await requireMember();
  const db = createServiceClient();
  const { data } = await db
    .from("blue_date_profile_media")
    .delete()
    .eq("id", String(form.get("item")))
    .eq("member", profile.id)
    .select("kind,path")
    .maybeSingle();
  if (data) await db.storage.from(mediaBucket(data.kind, data.path)).remove([data.path]);
  revalidatePath("/account/media");
}

export async function shareAlbum(form: FormData) {
  const { profile, supabase } = await requireMember();
  const id = String(form.get("match"));
  const { data: match } = await supabase.from("matches").select("id,user_a,user_b").eq("id", id).maybeSingle();
  if (!match || ![match.user_a, match.user_b].includes(profile.id)) return;
  const db = createServiceClient().from("blue_date_album_access");
  if (form.get("share") === "yes") await db.upsert({ member: profile.id, match_id: match.id }).throwOnError();
  else await db.delete().eq("member", profile.id).eq("match_id", match.id).throwOnError();
  revalidatePath("/account/media");
}
