"use server";

import { revalidatePath } from "next/cache";
import { getStaffSession } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";

export async function manageCommunity(operation: string, form: FormData) {
  const { staff, needsMfa } = await getStaffSession();
  const manageEvents = ["publishEvent", "cancelEvent"].includes(operation);
  if (
    !staff ||
    needsMfa ||
    !(staff.staff_role === "owner" || (manageEvents && staff.staff_role === "moderator"))
  ) {
    return "You don’t have permission to make this change.";
  }
  const field = (name: string) => String(form.get(name) ?? "").trim();
  const city = field("city").replace(/\s+/g, " ");
  const state = field("state").toUpperCase();
  let payload;
  switch (operation) {
    case "publishEvent":
      payload = {
        title: field("title"),
        venue: field("venue"),
        city,
        state,
        description: field("description"),
        starts_at: field("starts_at"),
        capacity: Number(field("capacity")),
      };
      break;
    case "cancelEvent":
      payload = { id: field("id") };
      break;
    case "holdCity":
    case "openCity":
      payload = { city, state };
      break;
    case "setCommunityFeature":
      payload = { key: field("key"), enabled: field("enabled") === "true" };
      break;
    default:
      return "Unknown action.";
  }
  const { error } = await createServiceClient().rpc("blue_date_community_admin", {
    actor_id: staff.id,
    operation_name: operation,
    payload,
  });
  if (error?.message.includes("PUBLISH_PAUSED")) return "Event publishing is currently paused.";
  if (error?.message.includes("INVALID_TIME")) return "Choose a future date and time.";
  if (error) return "Couldn’t save this change. Check the details and refresh before retrying.";
  revalidatePath("/admin/community");
  revalidatePath("/admin");
  revalidatePath("/events");
  revalidatePath("/plans");
  return null;
}
