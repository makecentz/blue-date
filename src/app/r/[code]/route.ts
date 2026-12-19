import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

// Creator referral links: /r/<code>
export async function GET(request: NextRequest, ctx: RouteContext<"/r/[code]">) {
  const { code: raw } = await ctx.params;
  const code = raw.toLowerCase();
  const res = NextResponse.redirect(new URL("/?ref=" + encodeURIComponent(code), request.url));
  if (!/^[a-z0-9-]{2,32}$/.test(code) || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res;
  const db = createServiceClient();
  const { data: creator } = await db.from("creators").select("id").eq("code", code).eq("active", true).maybeSingle();
  if (creator) {
    await db.from("referral_clicks").insert({ creator_id: creator.id });
    // First creator wins: don't overwrite an existing referral
    if (!request.cookies.get("bd_ref")) {
      res.cookies.set("bd_ref", code, { maxAge: 60 * 60 * 24 * 60, httpOnly: true, sameSite: "lax", path: "/", secure: true });
    }
  }
  return res;
}
