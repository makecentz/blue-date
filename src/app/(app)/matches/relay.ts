"use server";
import { requireMember } from "@/lib/session";
import { configuredRelay, shortLivedServers } from "./turn";

export async function relayForMatch(mid: string) {
  const provider = configuredRelay();
  if (!provider || typeof mid !== "string" || !/^[a-f0-9-]{36}$/i.test(mid)) return null;
  const { supabase, user } = await requireMember();
  if (!(await supabase.rpc("can_message", { mid })).data) return null;
  return shortLivedServers(provider, user.id);
}
