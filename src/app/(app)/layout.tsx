import { requireMember } from "@/lib/session";
import { MemberShell } from "@/components/MemberShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile: p, supabase } = await requireMember();
  const { data } = await supabase
    .from("blue_date_presence")
    .select("show_activity")
    .eq("member_id", p.id)
    .maybeSingle();
  return (
    <MemberShell
      member={{
        name: p.display_name,
        photo: p.photos[0],
        city: p.city,
        state: p.state,
        tier: p.tier,
        coins: p.coins,
      }}
      share={!!data?.show_activity}
    >
      {children}
    </MemberShell>
  );
}
