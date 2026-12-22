import { sendNotification } from "web-push";
import { createServiceClient } from "@/lib/supabase/server";
import { publicPushKey, validDevice } from "@/app/(app)/settings/push-config";

export const runtime = "nodejs";

type Delivery = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth_key: string;
  latest: string;
  previous: string;
};

export async function GET(request: Request) {
  const key = publicPushKey();
  if (!key || request.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET)
    return new Response(null, { status: 404 });
  const db = createServiceClient();
  const { data, error } = await db.rpc("blue_date_push_queue");
  if (error) return new Response(null, { status: 503 });
  let sent = 0,
    failed = 0,
    expired = 0;
  const queue = data as Delivery[];
  for (let offset = 0; offset < queue.length; offset += 6) {
    await Promise.all(
      queue.slice(offset, offset + 6).map(async (item) => {
        const device = { endpoint: item.endpoint, keys: { auth: item.auth_key, p256dh: item.p256dh } };
        if (!validDevice(device)) {
          failed++;
          return;
        }
        const lock = await db
          .from("blue_date_push_devices")
          .update({ notified_through: item.latest })
          .eq("id", item.id)
          .eq("notified_through", item.previous)
          .select("id")
          .maybeSingle();
        if (lock.error) {
          failed++;
          return;
        }
        if (!lock.data) return;
        try {
          await sendNotification(device, undefined, {
            TTL: 300,
            timeout: 5000,
            vapidDetails: {
              subject: process.env.BLUE_DATE_VAPID_SUBJECT!,
              publicKey: key,
              privateKey: process.env.BLUE_DATE_VAPID_PRIVATE_KEY!,
            },
          });
          sent++;
        } catch (error) {
          const code = (error as { statusCode?: number })?.statusCode;
          if (code === 404 || code === 410) {
            await db.from("blue_date_push_devices").delete().eq("id", item.id);
            expired++;
          } else {
            await db
              .from("blue_date_push_devices")
              .update({ notified_through: item.previous })
              .eq("id", item.id)
              .eq("notified_through", item.latest);
            failed++;
          }
        }
      }),
    );
  }
  return Response.json(
    { sent, failed, expired },
    { status: failed ? 503 : 200, headers: { "Cache-Control": "private, no-store" } },
  );
}
