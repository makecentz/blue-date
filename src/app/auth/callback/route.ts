import { isStaffOwner } from "@/lib/session";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const rawNext = url.searchParams.get("next") ?? "/discover";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/discover";
  if (code) {
    const supabase = await createClient();
    const { data } = await supabase.auth.exchangeCodeForSession(code);
    if (isStaffOwner(data.user)) return NextResponse.redirect(new URL("/admin", url.origin));
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
