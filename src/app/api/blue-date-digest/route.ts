import { createServiceClient } from "@/lib/supabase/server";
import { authorizedJob, canReceiveDigest, digestEnabled } from "@/app/(app)/notifications/config";

export const runtime = "nodejs";
export const maxDuration = 60;

type Recipient = { member_id: string; frequency: string; total: number; previous: string | null };

// An hourly scheduler can call this route. Summaries are opt-in, capped at 20
// per run, and pause during each recipient’s quiet hours. Never put profile
// names, locations, or message bodies into an external notification.
export async function GET(request: Request) {
  if (!digestEnabled() || !authorizedJob(request)) {
    return new Response(null, { status: 404 });
  }
  const deadline = Date.now() + 40_000;
  const db = createServiceClient();
  const { data, error } = await db.rpc("blue_date_digest_queue");
  if (error || !Array.isArray(data)) return new Response(null, { status: 503 });
  const from = process.env.RESEND_FROM_EMAIL!;
  const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL!).origin;
  let sent = 0,
    failed = 0;
  for (const r of data as Recipient[]) {
    if (Date.now() >= deadline) break;
    const result = await db.auth.admin.getUserById(r.member_id);
    if (result.error) {
      failed++;
      continue;
    }
    const user = result.data.user;
    if (!user?.email_confirmed_at || !canReceiveDigest(user.email)) continue;
    const claimTime = new Date().toISOString();
    // Compare-and-set prevents overlapping jobs from sending the same summary.
    const claim = db
      .from("blue_date_alert_settings")
      .update({ last_digest: claimTime })
      .eq("member_id", r.member_id)
      .eq("digest", r.frequency);
    if (r.previous) claim.eq("last_digest", r.previous);
    else claim.is("last_digest", null);
    const lock = await claim.select("member_id").maybeSingle();
    if (lock.error) {
      failed++;
      continue;
    }
    if (!lock.data) continue;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + process.env.RESEND_API_KEY,
        "Idempotency-Key": "summary-" + r.member_id + "-" + (r.previous ?? "first").replace(/[^0-9a-z]/gi, ""),
      },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        from: "Blue Date <" + from + ">",
        to: [user.email],
        subject: "Your " + r.frequency + " Blue Date summary",
        text:
          "You have " +
          r.total +
          " unread " +
          (r.total === 1 ? "update" : "updates") +
          ".\n\nOpen Blue Date\n" +
          origin +
          "/notifications\n\nYou requested this summary. Change frequency or turn off emails in Settings.\n" +
          origin +
          "/settings#alerts",
      }),
    }).catch(() => null);
    if (response?.ok) sent++;
    else {
      failed++;
      await db
        .from("blue_date_alert_settings")
        .update({ last_digest: r.previous })
        .eq("member_id", r.member_id)
        .eq("last_digest", claimTime);
      if (!response || [401, 403, 429].includes(response.status) || response.status >= 500) break;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 600));
  }
  return Response.json({ sent, failed }, { status: failed ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
