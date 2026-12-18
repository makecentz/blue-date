"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { errorMessage } from "@/lib/plans";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<Result<T>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: errorMessage(error) };
  return { ok: true, data: data as T };
}

export async function likeAction(target: string, kind: "like" | "super" | "pass", note?: string) {
  const res = await rpc<boolean>("like_profile", { target, like_kind: kind, like_note: note ?? null });
  if (res.ok && kind === "super") revalidatePath("/", "layout");
  return res;
}

export async function rewindAction() {
  const res = await rpc<string>("rewind", {});
  revalidatePath("/", "layout");
  return res;
}

export async function recordViewAction(target: string) {
  await rpc("record_view", { target });
}

export async function revealViewerAction(at: string) {
  const res = await rpc<string>("reveal_viewer", { at });
  revalidatePath("/viewed");
  revalidatePath("/", "layout");
  return res;
}

export async function revealLikerAction(at: string) {
  const res = await rpc<string>("reveal_liker", { at });
  revalidatePath("/likes");
  revalidatePath("/", "layout");
  return res;
}

export async function buyTimedAction(action: "boost_30m" | "spotlight_1h" | "incognito_24h" | "chat_pass_24h") {
  const res = await rpc<number>("buy_timed", { action });
  revalidatePath("/", "layout");
  return res;
}

export async function directHelloAction(target: string, body: string) {
  const text = body.trim().slice(0, 500);
  if (!text) return { ok: false as const, error: "Write a short hello first." };
  const res = await rpc<string>("direct_hello", { target, body: text });
  revalidatePath("/", "layout");
  return res;
}

export async function sendMessageAction(matchId: string, body: string): Promise<Result> {
  const text = body.trim().slice(0, 2000);
  if (!text) return { ok: false, error: "Message is empty." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const { error } = await supabase.from("messages").insert({ match_id: matchId, sender: user.id, body: text });
  if (error) return { ok: false, error: error.code === "42501" ? "LOCKED" : errorMessage(error) };
  return { ok: true };
}

export async function sendGiftAction(matchId: string, gift: string, body: string) {
  const res = await rpc("send_gift", { mid: matchId, gift_kind: gift, body });
  revalidatePath("/", "layout");
  return res;
}

export async function blockAction(target: string): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const { error } = await supabase.from("blocks").insert({ blocker: user.id, blocked: target });
  if (error && error.code !== "23505") return { ok: false, error: errorMessage(error) };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function reportAction(target: string, reason: string, details: string): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const { error } = await supabase.from("reports").insert({ reporter: user.id, reported: target, reason, details: details.slice(0, 1000) || null });
  if (error) return { ok: false, error: errorMessage(error) };
  await supabase.from("blocks").insert({ blocker: user.id, blocked: target });
  revalidatePath("/", "layout");
  return { ok: true };
}
