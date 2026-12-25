-- Supabase gives signed-in and signed-out visitors every privilege on new public
-- tables and views unless they are revoked. Row level security protects the tables,
-- but public_profiles runs as its owner, so a leftover write privilege on the view
-- let any signed-in account edit or delete another member's profile.
revoke all on public.public_profiles from public, anon, authenticated;
grant select on public.public_profiles to authenticated;

-- Keep only what the app uses. Everything else goes through checked functions or the server.
revoke all on public.profiles, public.creators, public.referral_clicks, public.commissions,
  public.trade_verifications, public.likes, public.matches, public.messages, public.blocks,
  public.reports, public.profile_views, public.coin_ledger, public.stripe_events,
  public.creator_applications, public.allowances, public.refund_totals, public.staff_log,
  public.support_cases from public, anon, authenticated;
grant select on public.profiles, public.creators, public.referral_clicks, public.commissions,
  public.trade_verifications, public.likes, public.matches, public.messages, public.blocks,
  public.coin_ledger, public.support_cases to authenticated;
grant insert (id, display_name, birthdate, gender, interested_in, city, state, bio, photos,
  works_trade, trade, years_in_trade, union_member, schedule, relationship_goal, wants_kids,
  prompts, availability) on public.profiles to authenticated;
-- Column lists stop members from forging timestamps, reviewers, staff replies or gifts.
grant insert (match_id, sender, body, reply_to) on public.messages to authenticated;
grant insert (user_id, document_path, doc_type) on public.trade_verifications to authenticated;
grant insert (blocker, blocked) on public.blocks to authenticated;
grant delete on public.blocks to authenticated;
grant insert (reporter, reported, reason, details) on public.reports to authenticated;
grant insert (member, topic, details) on public.support_cases to authenticated;

-- Whether someone else pays is private. Chat screens use blue_date_chat_access instead.
revoke execute on function public.is_paid(uuid) from public, anon, authenticated;

-- Members can only submit documents from their own folder.
alter policy "submit verification" on public.trade_verifications
  with check (user_id = auth.uid() and status = 'pending' and not priority
    and split_part(document_path, '/', 1) = auth.uid()::text);

-- Public photos are published by the server after review. Direct uploads and
-- deletions let a member swap an approved photo for an unreviewed file.
drop policy if exists "upload own photos" on storage.objects;
drop policy if exists "delete own photos" on storage.objects;

-- Storage refuses other file types and oversized files, whatever the browser claims.
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'] where id = 'photos';
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf'] where id = 'verifications';
update storage.buckets set file_size_limit = 26214400,
  allowed_mime_types = array['image/jpeg','video/mp4','video/webm','audio/mpeg','audio/mp4','audio/webm','audio/wav']
  where id = 'blue-date-profiles';
update storage.buckets set file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg','image/gif','audio/webm','audio/mp4','audio/ogg'] where id = 'blue-date-chat';

-- Slow down spam. Arguments: owner column, maximum rows, time window.
create function public.blue_date_flood_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare recent int;
begin
  execute format('select count(*) from %I.%I where %I::text = $1 and created_at > now() - $2::interval',
    tg_table_schema, tg_table_name, tg_argv[0])
    into recent using to_jsonb(new) ->> tg_argv[0], tg_argv[2];
  if recent >= tg_argv[1]::int then raise exception 'TOO_MANY_REQUESTS'; end if;
  return new;
end $$;
revoke execute on function public.blue_date_flood_guard() from public, anon, authenticated;
create index blue_date_messages_sender on public.messages((sender::text), created_at desc);
create trigger blue_date_message_flood before insert on public.messages
  for each row execute function public.blue_date_flood_guard('sender', '30', '1 minute');
create trigger blue_date_report_flood before insert on public.reports
  for each row execute function public.blue_date_flood_guard('reporter', '20', '1 day');
create trigger blue_date_case_flood before insert on public.support_cases
  for each row execute function public.blue_date_flood_guard('member', '20', '1 day');
create trigger blue_date_proof_flood before insert on public.trade_verifications
  for each row execute function public.blue_date_flood_guard('user_id', '10', '1 day');
create trigger blue_date_creator_flood before insert on public.creator_applications
  for each row execute function public.blue_date_flood_guard('email', '3', '1 day');
