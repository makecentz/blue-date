import { handlePlayNotification } from "@/lib/play";
import { playContext, playEnabled, verifiedPush } from "@/lib/play-server";

export const maxDuration = 60;

/** Google Play reports renewals, cancellations and refunds here through Pub/Sub. */
export async function POST(request: Request) {
  if (!playEnabled()) return new Response(null, { status: 404 });
  if (!(await verifiedPush(request))) return new Response(null, { status: 401 });
  let note;
  try {
    const { message } = await request.json();
    note = JSON.parse(Buffer.from(message.data, "base64").toString("utf8"));
  } catch {
    return new Response(null, { status: 400 });
  }
  try {
    await handlePlayNotification(playContext(), note);
    return new Response(null, { status: 204 });
  } catch (error) {
    // Pub/Sub sends the message again after an error.
    console.error("Google Play notification failed", error instanceof Error ? error.message : "unknown error");
    return new Response(null, { status: 500 });
  }
}
