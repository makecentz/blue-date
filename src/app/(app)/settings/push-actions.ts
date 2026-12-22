"use server";

import { requireMember } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { publicPushKey, validDevice, type Device } from "./push-config";

export async function manageDevice(device: Device, action: "status" | "add" | "remove") {
  const { profile } = await requireMember();
  if (!validDevice(device)) return "unsupported";
  const db = createServiceClient();
  if (action === "add") {
    if (!publicPushKey()) return "unavailable";
    const { error } = await db.rpc("blue_date_subscribe_push", {
      owner_id: profile.id,
      url: device.endpoint,
      device_key: device.keys.p256dh,
      device_auth: device.keys.auth,
    });
    if (error?.message.includes("DEVICE_LIMIT")) return "limit";
    return error ? "unavailable" : "enabled";
  }
  if (action === "remove") {
    const { error } = await db
      .from("blue_date_push_devices")
      .delete()
      .eq("member_id", profile.id)
      .eq("endpoint", device.endpoint);
    return error ? "unavailable" : "off";
  }
  const { data, error } = await db
    .from("blue_date_push_devices")
    .select("id")
    .eq("member_id", profile.id)
    .eq("endpoint", device.endpoint)
    .maybeSingle();
  return error ? "unavailable" : data ? "enabled" : "off";
}

// Members may need to stop alerts on a lost device or after permissions change.
export async function removeAllPushDevices() {
  const { profile } = await requireMember();
  const { error } = await createServiceClient()
    .from("blue_date_push_devices")
    .delete()
    .eq("member_id", profile.id);
  return !error;
}
