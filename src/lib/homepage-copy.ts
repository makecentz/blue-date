import "server-only";
import { createClient } from "@supabase/supabase-js";

export type HomepageCopy = {
  headline: string | null;
  intro: string | null;
  announcement: string | null;
  /** Path in the public photos bucket. Null shows the built-in pictures. */
  image: string | null;
};

export async function homepageCopy(): Promise<HomepageCopy> {
  const fallback = { headline: null, intro: null, announcement: null, image: null };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return fallback;
  try {
    // Public copy is readable independently from any visitor's session.
    const client = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data } = await client
      .from("blue_date_homepage")
      .select("headline,intro,announcement,image")
      .eq("singleton", true)
      .abortSignal(AbortSignal.timeout(2500))
      .maybeSingle<HomepageCopy>();
    return data ?? fallback;
  } catch {
    return fallback;
  }
}
