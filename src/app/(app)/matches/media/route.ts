import { createClient, createServiceClient } from "@/lib/supabase/server";

const bucket = "blue-date-chat";
function mediaType(bytes: Buffer) {
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  if (/^GIF8[79]a/.test(bytes.toString("ascii", 0, 6))) return "image/gif";
  if (bytes.subarray(0, 4).toString("hex") === "1a45dfa3") return "audio/webm";
  if (bytes.toString("ascii", 0, 4) === "OggS") return "audio/ogg";
  if (bytes.toString("ascii", 4, 8) === "ftyp") return "audio/mp4";
  return null;
}

// Always authorize against the current match, including for previously delivered media.
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  const db = await createClient();
  const { data } = await db.from("messages").select("match_id,media_key,media_type").eq("id", id).maybeSingle();
  if (!data?.media_key?.startsWith(data.match_id + "/") || !data.media_type)
    return new Response(null, { status: 404 });
  const file = await createServiceClient().storage.from(bucket).download(data.media_key);
  if (!file.data) return new Response(null, { status: 404 });
  return new Response(file.data, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": data.media_type,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const db = await createClient();
  const mid = new URL(request.url).searchParams.get("match");
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user || !mid || !(await db.rpc("can_message", { mid })).data) return new Response(null, { status: 403 });
  const { data: consent } = await db
    .from("blue_date_chat_presence")
    .select("accept_media")
    .eq("match_id", mid)
    .neq("member", user.id)
    .maybeSingle();
  if (!consent?.accept_media) return new Response(null, { status: 403 });
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 3_000_000) return new Response(null, { status: 413 });
  const bytes = Buffer.from(await request.arrayBuffer());
  const type = mediaType(bytes);
  if (!type || bytes.length !== size) return new Response(null, { status: 415 });
  const admin = createServiceClient();
  const store = admin.storage.from(bucket);
  const key = mid + "/" + crypto.randomUUID();
  const upload = await store.upload(key, bytes, { contentType: type });
  if (upload.error) return new Response(null, { status: 500 });
  const result = await admin
    .from("messages")
    .insert({
      match_id: mid,
      sender: user.id,
      media_key: key,
      media_type: type,
      body: type.startsWith("audio/") ? "Voice message" : "Photo",
    })
    .select("id,match_id,sender,body,gift,created_at,reply_to,media_type")
    .single();
  if (result.error) {
    await store.remove([key]);
    return new Response(null, { status: 409 });
  }
  return Response.json(result.data);
}
