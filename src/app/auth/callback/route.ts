import { isStaffOwner } from "@/lib/session";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const rawNext = url.searchParams.get("next") ?? "/home";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.includes("\\") &&
    !Array.from(rawNext).some((c) => c.charCodeAt(0) < 32) ? rawNext : "/home";
  if (code) {
    const supabase = await createClient();
    const { data } = await supabase.auth.exchangeCodeForSession(code);
    if (!data.user) return NextResponse.redirect(new URL("/login?expired=1", url.origin));
    if (isStaffOwner(data.user)) return NextResponse.redirect(new URL("/admin", url.origin));
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
