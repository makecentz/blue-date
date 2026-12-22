import { requireMember } from "@/lib/session";

// Every query uses the signed-in member's RLS context. No other member’s
// message body, like, profile visit, or private file path is included.
export async function GET() {
  const { supabase, profile, user } = await requireMember();
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  const requests = [
    ["profile_details", "blue_date_profile_details", "user_id", "*", "user_id"],
    [
      "preferences",
      "blue_date_alert_settings",
      "member_id",
      "channels,quiet,quiet_from,quiet_until,time_zone,digest",
      "member_id",
    ],
    ["feature_permission", "blue_date_feature_optins", "member_id", "opted_at", "member_id"],
    ["presence", "blue_date_presence", "member_id", "show_activity,available_until", "member_id"],
    ["searches", "blue_date_searches", "member_id", "name,filters", "name"],
    ["favorites", "blue_date_favorites", "member_id", "target_id,created_at", "target_id"],
    ["outgoing_likes", "likes", "liker", "likee,kind,note,created_at", "likee"],
    ["sent_messages", "messages", "sender", "id,match_id,body,gift,created_at", "id"],
    ["date_invitations_sent", "blue_date_plans", "inviter", "id,activity,venue,starts_at,status", "id"],
    ["event_bookings", "blue_date_rsvps", "member", "event_id,created_at", "event_id"],
    ["coin_activity", "coin_ledger", "user_id", "delta,reason,created_at", "id"],
  ];
  const payload: Record<string, unknown> = {
    created_at: new Date().toISOString(),
    email: user.email,
    profile: {
      display_name: profile.display_name,
      birthdate: profile.birthdate,
      gender: profile.gender,
      interested_in: profile.interested_in,
      city: profile.city,
      state: profile.state,
      bio: profile.bio,
      photos: profile.photos,
      works_trade: profile.works_trade,
      trade: profile.trade,
      years_in_trade: profile.years_in_trade,
      union_member: profile.union_member,
      schedule: profile.schedule,
      relationship_goal: profile.relationship_goal,
      wants_kids: profile.wants_kids,
      prompts: profile.prompts,
      availability: profile.availability,
      id_verified: profile.id_verified,
      trade_verified: profile.trade_verified,
      tier: profile.tier,
      coins: profile.coins,
    },
  };
  await Promise.all(
    requests.map(async ([key, table, column, fields, sort]) => {
      const records: unknown[] = [];
      for (;;) {
        const { data, error } = await supabase
          .from(table)
          .select(fields)
          .eq(column, profile.id)
          .order(sort)
          .range(records.length, records.length + 499);
        if (error) {
          payload[key] = null;
          return;
        }
        records.push(...data);
        if (data.length < 500) break;
      }
      payload[key] = records;
    }),
  );
  if (requests.some(([key]) => payload[key] === null))
    return new Response("We couldn’t prepare a complete download. Try again or request your data from Support.", {
      status: 503,
      headers,
    });
  return Response.json(payload, {
    headers: { ...headers, "Content-Disposition": 'attachment; filename="blue-date-data.json"' },
  });
}
