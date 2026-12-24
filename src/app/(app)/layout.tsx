import { requireMember } from "@/lib/session";
import { MemberShell } from "@/components/MemberShell";
import { configuredRelay } from "./matches/turn";
import { playEnabled } from "@/lib/play-server";
import { RestorePlayPurchases } from "@/app/pricing/Store";
import { IncomingCall } from "./matches/IncomingCall";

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
      {configuredRelay() && <IncomingCall me={p.id} />}
      {playEnabled() && <RestorePlayPurchases member={p.id} />}
      {children}
    </MemberShell>
  );
}
