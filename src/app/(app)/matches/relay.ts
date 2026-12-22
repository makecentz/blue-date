"use server";
import { createHmac } from "node:crypto";
import { requireMember } from "@/lib/session";

export async function relayForMatch(mid: string) {
  const urls = process.env.BLUE_DATE_TURN_URL;
  const secret = process.env.BLUE_DATE_TURN_SECRET;
  if (!urls || !secret || !/^turns?:/.test(urls)) return null;
  const { supabase, user } = await requireMember();
  if (!(await supabase.rpc("can_message", { mid })).data) return null;
  // coturn REST credentials expire automatically. The shared secret stays on the server.
  const username = Math.floor(Date.now() / 1000 + 3700) + ":" + user.id;
  const credential = createHmac("sha1", secret).update(username).digest("base64");
  return { urls, username, credential };
}
