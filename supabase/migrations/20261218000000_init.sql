-- Blue Date: initial schema
-- Run with `supabase db push` or paste into the Supabase SQL editor.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Creators (influencer revenue share)
-- ---------------------------------------------------------------------------
create table public.creators (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  code text not null unique check (code ~ '^[a-z0-9-]{2,32}$'),
  commission_rate numeric(4,3) not null default 0.200 check (commission_rate between 0 and 1),
  commission_months int not null default 12,
  stripe_account_id text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.referral_clicks (
  id bigint generated always as identity primary key,
  creator_id uuid not null references public.creators(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  birthdate date not null check (birthdate <= (current_date - interval '18 years')),
  gender text not null check (gender in ('man','woman','nonbinary')),
  interested_in text[] not null default '{}',
  city text not null,
  state text not null check (char_length(state) = 2),
  bio text check (char_length(bio) <= 600),
  photos text[] not null default '{}',
  works_trade boolean not null default false,
  trade text,
  years_in_trade int check (years_in_trade between 0 and 60),
  union_member boolean,
  schedule text check (schedule in ('early_days','days','nights','rotating','24_on_48_off','travel')),
  relationship_goal text check (relationship_goal in ('long_term','marriage','open_to_see','friends_first')),
  wants_kids text check (wants_kids in ('yes','no','open','have_kids')),
  prompts jsonb not null default '{}'::jsonb,
  -- fields below are managed by the server (see column grants)
  status text not null default 'pending' check (status in ('pending','approved','rejected','banned')),
  id_verified boolean not null default false,
  trade_verified boolean not null default false,
  tier text not null default 'free' check (tier in ('free','deluxe','vip')),
  coins int not null default 0 check (coins >= 0),
  last_free_reveal date,
  chat_pass_until timestamptz,
  incognito_until timestamptz,
  boost_until timestamptz,
  stripe_customer_id text unique,
  referred_by uuid references public.creators(id) on delete set null,
  referred_at timestamptz,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Men's profiles must be blue collar
  constraint men_must_work_trade check (gender <> 'man' or (works_trade and trade is not null))
);

create index profiles_status_idx on public.profiles(status);

-- Members can edit only their own profile fields, never tier, coins, status, etc.
revoke update on public.profiles from authenticated, anon;
grant update (display_name, birthdate, gender, interested_in, city, state, bio, photos,
  works_trade, trade, years_in_trade, union_member, schedule, relationship_goal, wants_kids,
  prompts, updated_at) on public.profiles to authenticated;
revoke insert on public.profiles from authenticated, anon;
grant insert (id, display_name, birthdate, gender, interested_in, city, state, bio, photos,
  works_trade, trade, years_in_trade, union_member, schedule, relationship_goal, wants_kids,
  prompts) on public.profiles to authenticated;

create or replace function public.is_paid(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select tier in ('deluxe','vip') from profiles where id = uid), false)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;

create or replace function public.is_approved(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'approved' from profiles where id = uid), false)
$$;

-- Safe, public columns of approved members
create view public.public_profiles as
  select id, display_name, date_part('year', age(birthdate))::int as age, gender, interested_in,
         city, state, bio, photos, works_trade, trade, years_in_trade, union_member, schedule,
         relationship_goal, wants_kids, prompts, id_verified, trade_verified,
         (tier = 'vip') as is_vip, (boost_until is not null and boost_until > now()) as boosted,
         created_at
  from public.profiles
  where status = 'approved';
revoke all on public.public_profiles from anon;
grant select on public.public_profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Trade verification
-- ---------------------------------------------------------------------------
create table public.trade_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_path text not null,
  doc_type text not null check (doc_type in ('license','union_card','certification','work_badge','pay_stub','other')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  priority boolean not null default false,
  notes text,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Likes, matches, messages
-- ---------------------------------------------------------------------------
create table public.likes (
  liker uuid not null references public.profiles(id) on delete cascade,
  likee uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'like' check (kind in ('like','super','pass')),
  note text check (char_length(note) <= 200),
  revealed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (liker, likee),
  check (liker <> likee)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  paid_open boolean not null default false, -- opened with a Direct Hello
  created_at timestamptz not null default now(),
  unique (user_a, user_b),
  check (user_a < user_b)
);

create table public.messages (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  sender uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  gift text,
  created_at timestamptz not null default now()
);
create index messages_match_idx on public.messages(match_id, created_at);

create table public.blocks (
  blocker uuid not null references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references public.profiles(id) on delete cascade,
  reported uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('scam','fake','harassment','inappropriate','underage','other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now()
);

-- Create a match when a like is mutual
create or replace function public.handle_like() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind in ('like','super') and exists (
    select 1 from likes where liker = new.likee and likee = new.liker and kind in ('like','super')
  ) then
    insert into matches(user_a, user_b)
    values (least(new.liker, new.likee), greatest(new.liker, new.likee))
    on conflict do nothing;
  end if;
  return new;
end $$;
create trigger likes_match after insert or update on public.likes
  for each row execute function public.handle_like();

create or replace function public.in_match(mid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from matches where id = mid and auth.uid() in (user_a, user_b))
$$;

-- Paid members can always chat. Free members can reply once a paid member
-- in the same match has written, or while a coin-bought chat pass is active.
create or replace function public.can_message(mid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.in_match(mid) and (
    public.is_paid(auth.uid())
    or exists (select 1 from profiles where id = auth.uid() and chat_pass_until > now())
    or exists (select 1 from matches where id = mid and paid_open)
    or exists (select 1 from messages m where m.match_id = mid and m.sender <> auth.uid() and public.is_paid(m.sender))
  ) and not exists (
    select 1 from matches x join blocks b
      on (b.blocker = x.user_a and b.blocked = x.user_b) or (b.blocker = x.user_b and b.blocked = x.user_a)
    where x.id = mid
  )
$$;

-- ---------------------------------------------------------------------------
-- Profile views ("Viewed you") and coins
-- ---------------------------------------------------------------------------
create table public.profile_views (
  viewer uuid not null references public.profiles(id) on delete cascade,
  viewed uuid not null references public.profiles(id) on delete cascade,
  revealed boolean not null default false,
  viewed_at timestamptz not null default now(),
  primary key (viewer, viewed),
  check (viewer <> viewed)
);

create table public.coin_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  delta int not null,
  reason text not null,
  ref text,
  created_at timestamptz not null default now()
);
create unique index coin_ledger_ref_idx on public.coin_ledger(ref) where ref is not null;

-- Coin prices (keep in sync with src/lib/plans.ts)
create or replace function public.coin_cost(action text) returns int
language sql immutable as $$
  select case action
    when 'reveal_viewer' then 1
    when 'reveal_like' then 1
    when 'super_like' then 1
    when 'rewind' then 1
    when 'direct_hello' then 2
    when 'incognito_24h' then 2
    when 'chat_pass_24h' then 3
    when 'boost_30m' then 3
    when 'priority_verification' then 3
    when 'spotlight_1h' then 5
    when 'gift_coffee' then 1
    when 'gift_hard_hat' then 2
    when 'gift_rose' then 3
    else null end
$$;

-- Internal: take coins from the signed-in member or raise
create or replace function public._charge(uid uuid, action text, ref text default null) returns int
language plpgsql security definer set search_path = public as $$
declare cost int := coin_cost(action); left_over int;
begin
  if cost is null then raise exception 'unknown action %', action; end if;
  update profiles set coins = coins - cost where id = uid and coins >= cost returning coins into left_over;
  if not found then raise exception 'NOT_ENOUGH_COINS'; end if;
  insert into coin_ledger(user_id, delta, reason, ref) values (uid, -cost, action, ref);
  return left_over;
end $$;
revoke execute on function public._charge(uuid, text, text) from public, anon, authenticated;

-- Log a profile view (skipped while the viewer is incognito)
create or replace function public.record_view(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me profiles;
begin
  select * into me from profiles where id = auth.uid();
  if me.id is null or target = me.id or me.status <> 'approved' then return; end if;
  if me.tier = 'vip' or (me.incognito_until is not null and me.incognito_until > now()) then return; end if;
  insert into profile_views(viewer, viewed) values (me.id, target)
  on conflict (viewer, viewed) do update set viewed_at = now();
end $$;

-- Who viewed me: faces and names are hidden unless revealed or the member is paid
create or replace function public.get_viewers()
returns table (viewer uuid, revealed boolean, viewed_at timestamptz, display_name text, age int,
               city text, state text, trade text, photo text, free_reveal_available boolean)
language sql stable security definer set search_path = public as $$
  with me as (select * from profiles where id = auth.uid())
  select
    case when v.revealed or is_paid(me.id) then v.viewer end,
    v.revealed or is_paid(me.id),
    v.viewed_at,
    case when v.revealed or is_paid(me.id) then p.display_name end,
    p.age,
    p.city, p.state, p.trade,
    -- the first photo is always returned so the app can show it blurred
    p.photos[1],
    (me.last_free_reveal is distinct from current_date)
  from me
  join profile_views v on v.viewed = me.id
  join public_profiles p on p.id = v.viewer
  where not exists (select 1 from blocks b where b.blocker = me.id and b.blocked = v.viewer)
  order by v.viewed_at desc
  limit 100
$$;

-- Reveal one viewer: free once a day, then 1 coin. Takes the viewed_at of the row
-- (the app never learns the viewer's id until the reveal).
create or replace function public.reveal_viewer(at timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare me profiles; v profile_views;
begin
  select * into me from profiles where id = auth.uid() for update;
  select * into v from profile_views where viewed = me.id and viewed_at = at limit 1;
  if v.viewer is null then raise exception 'NOT_FOUND'; end if;
  if v.revealed or me.tier in ('deluxe','vip') then return v.viewer; end if;
  if me.last_free_reveal is distinct from current_date then
    update profiles set last_free_reveal = current_date where id = me.id;
  else
    perform _charge(me.id, 'reveal_viewer', null);
  end if;
  update profile_views set revealed = true where viewer = v.viewer and viewed = me.id;
  return v.viewer;
end $$;

-- Who liked me (hidden for free members unless revealed with a coin)
create or replace function public.get_likers()
returns table (liker uuid, revealed boolean, kind text, note text, created_at timestamptz,
               display_name text, age int, city text, state text, trade text, photo text)
language sql stable security definer set search_path = public as $$
  with me as (select * from profiles where id = auth.uid())
  select
    case when l.revealed or is_paid(me.id) then l.liker end,
    l.revealed or is_paid(me.id), l.kind, l.note, l.created_at,
    case when l.revealed or is_paid(me.id) then p.display_name end,
    p.age, p.city, p.state, p.trade, p.photos[1]
  from me
  join likes l on l.likee = me.id and l.kind in ('like','super')
  join public_profiles p on p.id = l.liker
  where not exists (select 1 from likes back where back.liker = me.id and back.likee = l.liker)
  order by (l.kind = 'super') desc, l.created_at desc
  limit 100
$$;

create or replace function public.reveal_liker(at timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare me profiles; l likes;
begin
  select * into me from profiles where id = auth.uid() for update;
  select * into l from likes where likee = me.id and created_at = at limit 1;
  if l.liker is null then raise exception 'NOT_FOUND'; end if;
  if not (l.revealed or me.tier in ('deluxe','vip')) then
    perform _charge(me.id, 'reveal_like', null);
    update likes set revealed = true where liker = l.liker and likee = me.id;
  end if;
  return l.liker;
end $$;

-- Daily like limit for free members
create or replace function public.like_profile(target uuid, like_kind text default 'like', like_note text default null)
returns boolean -- true when it created a match
language plpgsql security definer set search_path = public as $$
declare me profiles; today_count int; matched boolean;
begin
  select * into me from profiles where id = auth.uid();
  if me.status <> 'approved' then raise exception 'NOT_APPROVED'; end if;
  if not is_approved(target) then raise exception 'NOT_FOUND'; end if;
  if like_kind not in ('like','super','pass') then raise exception 'BAD_KIND'; end if;
  if like_kind = 'like' and me.tier = 'free' then
    select count(*) into today_count from likes
      where liker = me.id and kind in ('like','super') and created_at >= date_trunc('day', now());
    if today_count >= 10 then raise exception 'DAILY_LIMIT'; end if;
  end if;
  if like_kind = 'super' then perform _charge(me.id, 'super_like', null); end if;
  insert into likes(liker, likee, kind, note) values (me.id, target, like_kind, like_note)
  on conflict (liker, likee) do update set kind = excluded.kind, note = excluded.note, created_at = now();
  select exists (select 1 from matches where user_a = least(me.id, target) and user_b = greatest(me.id, target))
    into matched;
  return matched;
end $$;

-- Undo the last pass (free for paid members, 1 coin otherwise)
create or replace function public.rewind() returns uuid
language plpgsql security definer set search_path = public as $$
declare me profiles; last_pass likes;
begin
  select * into me from profiles where id = auth.uid();
  select * into last_pass from likes where liker = me.id and kind = 'pass' order by created_at desc limit 1;
  if last_pass.likee is null then raise exception 'NOTHING_TO_UNDO'; end if;
  if me.tier = 'free' then perform _charge(me.id, 'rewind', null); end if;
  delete from likes where liker = me.id and likee = last_pass.likee;
  return last_pass.likee;
end $$;

-- Timed coin purchases: boost, spotlight, incognito, chat pass
create or replace function public.buy_timed(action text) returns int
language plpgsql security definer set search_path = public as $$
declare left_over int;
begin
  if action not in ('boost_30m','spotlight_1h','incognito_24h','chat_pass_24h') then
    raise exception 'BAD_ACTION';
  end if;
  left_over := _charge(auth.uid(), action, null);
  update profiles set
    boost_until = case when action in ('boost_30m','spotlight_1h')
      then greatest(coalesce(boost_until, now()), now()) + case when action = 'boost_30m' then interval '30 minutes' else interval '1 hour' end
      else boost_until end,
    incognito_until = case when action = 'incognito_24h' then greatest(coalesce(incognito_until, now()), now()) + interval '24 hours' else incognito_until end,
    chat_pass_until = case when action = 'chat_pass_24h' then greatest(coalesce(chat_pass_until, now()), now()) + interval '24 hours' else chat_pass_until end
  where id = auth.uid();
  return left_over;
end $$;

-- Direct Hello: start a conversation without a match (2 coins)
create or replace function public.direct_hello(target uuid, body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); mid uuid;
begin
  if not is_approved(me) or not is_approved(target) or me = target then raise exception 'NOT_FOUND'; end if;
  if exists (select 1 from blocks where (blocker = target and blocked = me) or (blocker = me and blocked = target)) then
    raise exception 'BLOCKED';
  end if;
  perform _charge(me, 'direct_hello', null);
  insert into matches(user_a, user_b) values (least(me, target), greatest(me, target))
    on conflict (user_a, user_b) do update set paid_open = true
    returning id into mid;
  -- A Direct Hello opens the chat for both people
  update matches set paid_open = true where id = mid;
  insert into messages(match_id, sender, body) values (mid, me, body);
  return mid;
end $$;

-- Gifts in chat
create or replace function public.send_gift(mid uuid, gift_kind text, body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not in_match(mid) then raise exception 'NOT_FOUND'; end if;
  if gift_kind not in ('gift_coffee','gift_hard_hat','gift_rose') then raise exception 'BAD_GIFT'; end if;
  perform _charge(auth.uid(), gift_kind, null);
  insert into messages(match_id, sender, body, gift) values (mid, auth.uid(), coalesce(nullif(body,''), 'Sent you a gift'), gift_kind);
end $$;

-- Server only (Stripe webhook): credit coins once per Stripe reference
create or replace function public.credit_coins(uid uuid, amount int, reason text, stripe_ref text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into coin_ledger(user_id, delta, reason, ref) values (uid, amount, reason, stripe_ref);
  update profiles set coins = coins + amount where id = uid;
exception when unique_violation then
  null; -- already credited
end $$;
revoke execute on function public.credit_coins(uuid, int, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Payments bookkeeping
-- ---------------------------------------------------------------------------
create table public.stripe_events (
  id text primary key,
  type text not null,
  created_at timestamptz not null default now()
);

create table public.commissions (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete cascade,
  member_id uuid references public.profiles(id) on delete set null,
  stripe_ref text not null unique,
  kind text not null check (kind in ('subscription','coins')),
  amount_cents int not null,
  commission_cents int not null,
  status text not null default 'pending' check (status in ('pending','payable','paid','reversed')),
  available_at timestamptz not null default (now() + interval '30 days'),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.creators enable row level security;
alter table public.referral_clicks enable row level security;
alter table public.trade_verifications enable row level security;
alter table public.likes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.profile_views enable row level security;
alter table public.coin_ledger enable row level security;
alter table public.stripe_events enable row level security;
alter table public.commissions enable row level security;

create policy "own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "create own profile" on public.profiles for insert with check (id = auth.uid());
create policy "edit own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy "creator sees self" on public.creators for select using (user_id = auth.uid() or public.is_admin());
create policy "creator sees own clicks" on public.referral_clicks for select
  using (exists (select 1 from creators c where c.id = creator_id and c.user_id = auth.uid()) or public.is_admin());
create policy "creator sees own commissions" on public.commissions for select
  using (exists (select 1 from creators c where c.id = creator_id and c.user_id = auth.uid()) or public.is_admin());

create policy "own verifications" on public.trade_verifications for select using (user_id = auth.uid() or public.is_admin());
create policy "submit verification" on public.trade_verifications for insert with check (user_id = auth.uid() and status = 'pending' and not priority);

create policy "own likes" on public.likes for select using (liker = auth.uid());

create policy "my matches" on public.matches for select using (auth.uid() in (user_a, user_b));

create policy "read match messages" on public.messages for select using (public.in_match(match_id));
create policy "send message" on public.messages for insert
  with check (sender = auth.uid() and gift is null and public.can_message(match_id));

create policy "my blocks" on public.blocks for select using (blocker = auth.uid());
create policy "block" on public.blocks for insert with check (blocker = auth.uid());
create policy "unblock" on public.blocks for delete using (blocker = auth.uid());

create policy "file report" on public.reports for insert with check (reporter = auth.uid());
create policy "admin reports" on public.reports for select using (public.is_admin());

create policy "own ledger" on public.coin_ledger for select using (user_id = auth.uid());
-- profile_views, stripe_events: no direct access; use the functions above.

-- Realtime chat
alter publication supabase_realtime add table public.messages;

-- ---------------------------------------------------------------------------
-- Storage: profile photos (public) and verification documents (private)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('photos', 'photos', true) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('verifications', 'verifications', false) on conflict do nothing;

create policy "upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "upload own verification" on storage.objects for insert to authenticated
  with check (bucket_id = 'verifications' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "admins read verifications" on storage.objects for select to authenticated
  using (bucket_id = 'verifications' and public.is_admin());

-- ---------------------------------------------------------------------------
-- Creator applications (public form)
-- ---------------------------------------------------------------------------
create table public.creator_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) <= 200),
  handle text not null check (char_length(handle) <= 200),
  platform text not null check (char_length(platform) <= 40),
  followers text check (char_length(followers) <= 40),
  message text check (char_length(message) <= 1000),
  status text not null default 'new' check (status in ('new','approved','declined')),
  created_at timestamptz not null default now()
);
alter table public.creator_applications enable row level security;
create policy "admins read applications" on public.creator_applications for select using (public.is_admin());
-- Inserts go through the server with the service role.
