import type { PublicProfile } from "@/lib/session";

export type Contact = Pick<
  PublicProfile,
  | "id"
  | "photos"
  | "display_name"
  | "trade"
  | "age"
  | "city"
  | "state"
  | "id_verified"
  | "bio"
  | "relationship_goal"
  | "schedule"
>;
export type Thread = {
  match_id: string;
  partner: string;
  matched_at: string;
  last_text: string | null;
  last_sender: string | null;
  last_at: string | null;
  pinned: boolean;
  archived: boolean;
  seen_at: string | null;
};
export type Conversation = Thread & { other: Contact };
export type Msg = {
  id: number;
  match_id: string;
  sender: string;
  body: string;
  gift: string | null;
  created_at: string;
  reply_to: number | null;
  media_type: string | null;
};
export type Presence = {
  member: string;
  accept_media: boolean;
  read_at: string | null;
  typing_until: string | null;
};
export type Reaction = {
  member: string;
  message_id: number;
  reaction: "heart" | "laugh" | "like" | "star" | null;
};

export function messagePreview(m: Msg) {
  if (m.media_type) return m.media_type.startsWith("audio/") ? "Voice message" : "Photo";
  return m.body;
}
