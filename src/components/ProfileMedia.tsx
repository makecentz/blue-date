import { Photo } from "./ui";
import { mediaLabels, type Media } from "@/lib/profile-details";

export function ProfileMedia({ item }: { item: Media }) {
  if (!item.url) return <p className="text-sm text-steel">This file is unavailable. Reload to try again.</p>;
  if (item.kind === "video")
    return (
      <video
        controls
        playsInline
        preload="metadata"
        className="max-h-96 w-full rounded-2xl bg-ink"
        src={item.url}
        aria-label="Video introduction"
      />
    );
  if (item.kind === "voice")
    return <audio controls preload="metadata" className="w-full" src={item.url} aria-label="Voice introduction" />;
  return <Photo src={item.url} name={mediaLabels[item.kind]} className="aspect-square w-full rounded-2xl" />;
}
