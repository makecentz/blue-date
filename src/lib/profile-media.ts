import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { publicPhoto, type MediaKind, type Media } from "@/lib/profile-details";

const bucket = "blue-date-profiles";
type PhotoStage = "signup" | "review";
export function isStagedPhoto(member: string, path: string, stage: PhotoStage) {
  return (
    path.startsWith(member + "/" + stage + "-") && /^[a-f0-9-]{36}\/(signup|review)-[a-f0-9-]{36}\.jpg$/.test(path)
  );
}

export function mediaBucket(kind: MediaKind, path: string) {
  return kind === "photo" && !isStagedPhoto(path.split("/")[0], path, "review") ? "photos" : bucket;
}

export async function signedMedia(item: {
  id: string;
  kind: MediaKind;
  path: string;
  status: Media["status"];
}): Promise<Media> {
  const { id, kind, path, status } = item;
  const url =
    mediaBucket(kind, path) === "photos"
      ? publicPhoto(path)
      : ((await createServiceClient().storage.from(bucket).createSignedUrl(path, 600)).data?.signedUrl ?? "");
  return { id, kind, status, url };
}

// Pending applications may predate private staging. Leave those existing URLs intact.
export async function applicationPreviews(member: string, photos: string[]) {
  const paths = photos.filter((p) => isStagedPhoto(member, p, "signup"));
  if (!paths.length) return photos;
  const { data } = await createServiceClient().storage.from(bucket).createSignedUrls(paths, 600);
  const links = new Map(data?.map((file) => [file.path, file.signedUrl]));
  return photos.map((p) => (paths.includes(p) ? links.get(p) || "" : p));
}

export async function validSignupPhotos(member: string, photos: string[]) {
  if (!photos.every((p) => isStagedPhoto(member, p, "signup"))) return false;
  const { data } = await createServiceClient().storage.from(bucket).list(member, { search: "signup-" });
  return photos.every((p) =>
    data?.some(
      (item) =>
        p === member + "/" + item.name &&
        item.metadata?.mimetype === "image/jpeg" &&
        item.metadata.size > 0 &&
        item.metadata.size <= 5 * 1024 ** 2,
    ),
  );
}

// Called only after staff and eligibility checks. Fresh destination names keep
// concurrent decisions separate so a losing review can safely roll back its copies.
export async function publishPhotos(
  member: string,
  photos: string[],
  stage: PhotoStage,
  commit: (urls: string[]) => Promise<void>,
) {
  const storage = createServiceClient().storage;
  const published: string[] = [];
  const staged: string[] = [];
  const urls: string[] = [];
  try {
    for (const path of photos) {
      if (!isStagedPhoto(member, path, stage)) {
        if (!path.startsWith(publicPhoto(member + "/"))) throw new Error("Invalid application photo.");
        urls.push(path);
        continue;
      }
      const target = member + "/" + crypto.randomUUID() + ".jpg";
      const { error } = await storage.from(bucket).copy(path, target, { destinationBucket: "photos" });
      if (error) throw error;
      published.push(target);
      staged.push(path);
      urls.push(publicPhoto(target));
    }
    await commit(urls);
  } catch (error) {
    if (published.length) await storage.from("photos").remove(published);
    throw error;
  }
  if (staged.length) await storage.from(bucket).remove(staged);
}
