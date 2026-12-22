-- Contact exclusions never create ordinary blocks or expose membership.
-- No schema changes or triggers on shared auth.users. Index the email only
-- when a Blue Date profile is created, approved or reapproved.
create schema blue_date_private;
revoke all on schema blue_date_private from public,anon,authenticated,service_role;
create table blue_date_private.salt (
 singleton boolean primary key default true check(singleton), value text not null
);
insert into blue_date_private.salt(value) values(gen_random_uuid()::text || gen_random_uuid()::text);
create function blue_date_private.email_digest(address text)
returns bytea language sql stable strict security definer set search_path='' as $$
 select pg_catalog.sha256(pg_catalog.convert_to(s.value||lower(btrim(address)), 'UTF8'))
 from blue_date_private.salt s
$$;

create table blue_date_private.identities (
 member uuid primary key references public.profiles on delete cascade,
 email_key bytea not null
);
create index blue_date_identity_digest on blue_date_private.identities(email_key);

create table public.blue_date_hidden_contacts (
 id uuid primary key default gen_random_uuid(),
 member uuid not null references public.profiles on delete cascade,
 label text not null check(length(btrim(label)) between 1 and 45 and strpos(label,'@')=0),
 email_key bytea not null, created_at timestamptz not null default now(),
 unique(member,email_key)
);
create index blue_date_excluded_digest on public.blue_date_hidden_contacts(email_key,member);
alter table public.blue_date_hidden_contacts enable row level security;
revoke all on public.blue_date_hidden_contacts from public,anon,authenticated,service_role;
grant select(id,member,label,created_at),delete on public.blue_date_hidden_contacts to service_role;

-- PGlite fixtures may have id-only Auth records. Missing addresses cannot match.
insert into blue_date_private.identities(member,email_key)
 select p.id,blue_date_private.email_digest(to_jsonb(u)->>'email') from public.profiles p
 join auth.users u on p.id=u.id where coalesce(to_jsonb(u)->>'email','')<>'';

create function blue_date_private.refresh_identity() returns trigger
language plpgsql security definer set search_path='' as $$
declare address text;
begin
 select to_jsonb(u)->>'email' into address from auth.users u where u.id=new.id;
 if coalesce(address,'')<>'' then
   insert into blue_date_private.identities(member,email_key) values(new.id,blue_date_private.email_digest(address))
   on conflict(member) do update set email_key=excluded.email_key;
 end if;
 return new;
end $$;
create trigger blue_date_refresh_identity after insert or update of status on public.profiles
  for each row execute function blue_date_private.refresh_identity();

-- The save path never queries auth or tests for another person's account.
create function public.blue_date_hide_contact(owner_id uuid,address text,nickname text) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.profiles where id=owner_id and status='approved' for update;
 if not found or length(address) not between 3 and 254 or strpos(address,'@')<2
    or (select count(*) from public.blue_date_hidden_contacts where member=owner_id)>=100
 then raise exception 'LIMIT'; end if;
 insert into public.blue_date_hidden_contacts(member,label,email_key)
 values(owner_id,btrim(nickname),blue_date_private.email_digest(address))
 on conflict(member,email_key) do update set label=excluded.label;
end $$;
revoke all on function public.blue_date_hide_contact(uuid,text,text) from public,anon,authenticated;
grant execute on function public.blue_date_hide_contact(uuid,text,text) to service_role;

-- This internal relation is never granted to members. It deliberately resolves
-- addresses at read time so future signups and removals work without a backfill.
create view blue_date_private.exclusions as
 select blocker,blocked from public.blocks
 union all
 select h.member,i.member from public.blue_date_hidden_contacts h
 join blue_date_private.identities i on i.email_key=h.email_key and h.member<>i.member;
revoke all on all tables in schema blue_date_private from public,anon,authenticated,service_role;
revoke all on all functions in schema blue_date_private from public,anon,authenticated,service_role;
alter table blue_date_private.identities enable row level security;
alter table blue_date_private.salt enable row level security;

create table public.blue_date_call_preferences (
 member uuid primary key references public.profiles on delete cascade,
 receive_calls boolean not null default true
);
alter table public.blue_date_call_preferences enable row level security;
revoke all on public.blue_date_call_preferences from public,anon,authenticated;
grant select,insert,update on public.blue_date_call_preferences to authenticated;
create policy "own call preference" on public.blue_date_call_preferences for all to authenticated
 using (member=(select auth.uid())) with check (member=(select auth.uid()) and public.is_approved((select auth.uid())));

-- Stop receiving new offers when requested, and recheck consent at answer time.
create function blue_date_private.guard_calls() returns trigger
language plpgsql security definer set search_path='' as $$
declare recipient uuid;
begin
 if new.offer is null then return new; end if;
 select case when user_a=new.caller then user_b else user_a end into recipient
 from public.matches where id=new.match_id;
 if exists(select from public.blue_date_call_preferences where member=recipient and not receive_calls)
 then raise exception 'NO_ACTIVE_CALL'; end if;
 return new;
end $$;
create trigger blue_date_call_consent before insert or update on public.blue_date_calls
 for each row execute function blue_date_private.guard_calls();
revoke all on function blue_date_private.guard_calls() from public,anon,authenticated,service_role;

create function public.blue_date_reset_media() returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_approved(auth.uid()) then raise exception 'UNAVAILABLE'; end if;
 update public.blue_date_chat_presence set accept_media=false where member=auth.uid() and accept_media;
 delete from public.blue_date_album_access where member=auth.uid();
end $$;
revoke all on function public.blue_date_reset_media() from public,anon;
grant execute on function public.blue_date_reset_media() to authenticated;

-- Set-based anti-joins let the planner build each exclusion list once per discovery query.

create or replace view public.public_profiles with (security_barrier=true) as
 select id, display_name, date_part('year',age(birthdate))::int as age, gender, interested_in,
        city,state,bio,photos,works_trade,trade,years_in_trade,union_member,schedule,
        relationship_goal,wants_kids,prompts,id_verified,trade_verified,
        (tier='vip') as is_vip,(boost_until is not null and boost_until>now()) as boosted,created_at
 from public.profiles p where status='approved' and public.is_approved((select auth.uid()))
 and p.id not in (select blocked from blue_date_private.exclusions where blocker=(select auth.uid()))
 and p.id not in (select blocker from blue_date_private.exclusions where blocked=(select auth.uid()));



create or replace function public.blue_date_can_view_profile(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_approved(auth.uid()) and public.is_approved(target) and not exists (
    select 1 from blue_date_private.exclusions where (blocker,blocked) in ((auth.uid(),target),(target,auth.uid()))
  )
$$;

create or replace function public.can_message(mid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.matches m where m.id=mid and m.unmatched_at is null
   and auth.uid() in (m.user_a,m.user_b)
   and public.is_approved(m.user_a) and public.is_approved(m.user_b)
   and not exists(select from blue_date_private.exclusions b where (b.blocker,b.blocked)
     in ((m.user_a,m.user_b),(m.user_b,m.user_a))))
$$;

create or replace function public.in_match(mid uuid) returns boolean language sql stable security invoker set search_path='' as $$ select public.can_message(mid) $$;

create or replace function public.blue_date_message_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare partner uuid;
begin
 select case when user_a=new.sender then user_b else user_a end into partner
 from public.matches where id=new.match_id and new.sender in (user_a,user_b) and unmatched_at is null;
 if partner is null or not public.is_approved(partner) or not public.is_approved(new.sender)
  or exists(select from blue_date_private.exclusions b where (b.blocker,b.blocked) in ((new.sender,partner),(partner,new.sender)))
 then raise exception 'BLOCKED'; end if;
 if new.media_key is not null and not exists (
   select from public.blue_date_chat_presence where match_id=new.match_id and member=partner and accept_media
 ) then raise exception 'CONSENT_REQUIRED'; end if;
 return new;
end $$;

create or replace function public.shared_times() returns table(member uuid, slots text[])
language sql stable security definer set search_path=public as $$
 select p.id,array(select unnest(p.availability) intersect select unnest(me.availability))
 from profiles p join profiles me on me.id=auth.uid()
 where p.status='approved' and me.status='approved' and p.id<>me.id
 and p.availability && me.availability
 and not exists(select from blue_date_private.exclusions where (blocker,blocked) in ((p.id,me.id),(me.id,p.id)))
$$;

create or replace function public.blue_date_notifications_for(uid uuid)
returns table(category text, label text, destination text, happened_at timestamptz)
language sql stable security definer set search_path='' as $$
  with active as (
    select m.id,m.created_at,m.paid_open,p.id as partner,p.display_name
    from public.matches m join public.profiles p on p.id=case when m.user_a=uid then m.user_b else m.user_a end
    where uid in (m.user_a,m.user_b) and m.unmatched_at is null and p.status='approved'
      and not exists(select from blue_date_private.exclusions b where (b.blocker,b.blocked) in ((uid,p.id),(p.id,uid)))
  ), source as (
    select 'likes'::text as kind,case when l.kind='super' then 'Someone sent a Super Like' else 'Someone liked your profile' end as title,
      '/likes'::text as href,l.created_at as ts
    from public.likes l where l.likee=uid and l.kind in ('like','super') and public.is_approved(l.liker)
      and not exists(select from blue_date_private.exclusions b where (b.blocker,b.blocked) in ((uid,l.liker),(l.liker,uid)))
    union all
    select 'views','Someone viewed your profile','/viewed',v.viewed_at
    from public.profile_views v where v.viewed=uid and public.is_approved(v.viewer)
      and not exists(select from blue_date_private.exclusions b where (b.blocker,b.blocked) in ((uid,v.viewer),(v.viewer,uid)))
    union all
    select 'matches','You matched with '||a.display_name,'/matches/'||a.id,a.created_at from active a where not a.paid_open
    union all
    select 'messages','New message from '||a.display_name,'/matches/'||a.id,m.created_at
    from active a join lateral (
      select x.created_at from public.messages x where x.match_id=a.id and x.sender=a.partner
        and x.body <> 'I sent a date invitation. Open Date plans to see the details and respond.'
      order by x.created_at desc limit 1
    ) m on true
    union all
    select 'plans',a.display_name||' invited you on a date','/plans',d.created_at
    from public.blue_date_plans d join active a on a.id=d.match_id
      where d.inviter<>uid and d.status='pending' and d.starts_at>now()
    union all
    select 'plans','Upcoming date with '||a.display_name,'/plans',greatest(d.created_at,d.starts_at-interval '24 hours')
    from public.blue_date_plans d join active a on a.id=d.match_id
      where d.status='accepted' and d.starts_at between now() and now()+interval '24 hours'
    union all
    select 'events','New event in '||e.city||' · '||e.title,'/events',e.created_at
    from public.blue_date_events e join public.profiles me on me.id=uid
      where not e.cancelled and e.starts_at>now() and lower(e.city)=lower(me.city) and e.state=upper(me.state)
    union all
    select 'events','Coming up · '||e.title,'/events',greatest(r.created_at,e.starts_at-interval '24 hours')
    from public.blue_date_events e join public.blue_date_rsvps r on r.event_id=e.id and r.member=uid
      where not e.cancelled and e.starts_at between now() and now()+interval '24 hours'
  )
  select s.kind,s.title,s.href,s.ts from source s
    left join public.blue_date_alert_settings prefs on prefs.member_id=uid
    where public.is_approved(uid) and s.ts>=now()-interval '30 days'
      and (prefs.member_id is null or s.kind=any(prefs.channels))
    order by s.ts desc,s.kind,s.href limit 100
$$;

create or replace function public.record_view(target uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me profiles;
begin
  select * into me from profiles where id = auth.uid();
  if me.id is null or target = me.id or me.status <> 'approved' then return; end if;
  if not public.blue_date_can_view_profile(target) then return; end if;
  if me.tier = 'vip' or (me.incognito_until is not null and me.incognito_until > now()) then return; end if;
  insert into profile_views(viewer, viewed) values (me.id, target)
  on conflict (viewer, viewed) do update set viewed_at = now();
end $$;

create or replace function public.direct_hello(target uuid, body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); mid uuid;
begin
  if not is_approved(me) or not is_approved(target) or me = target then raise exception 'NOT_FOUND'; end if;
  if exists (select 1 from blue_date_private.exclusions where (blocker = target and blocked = me) or (blocker = me and blocked = target)) then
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

create or replace function public.reveal_liker(at timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare me profiles; l likes;
begin
  select * into me from profiles where id = auth.uid() for update;
  select * into l from likes where likee = me.id and created_at = at limit 1;
  if l.liker is null or not public.blue_date_can_view_profile(l.liker) then raise exception 'NOT_FOUND'; end if;
  if not (l.revealed or me.tier in ('deluxe','vip')) then
    perform _charge(me.id, 'reveal_like', null);
    update likes set revealed = true where liker = l.liker and likee = me.id;
  end if;
  return l.liker;
end $$;

create or replace function public.reveal_viewer(at timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
declare me profiles; v profile_views;
begin
  select * into me from profiles where id = auth.uid() for update;
  select * into v from profile_views where viewed = me.id and viewed_at = at limit 1;
  if v.viewer is null or not public.blue_date_can_view_profile(v.viewer) then raise exception 'NOT_FOUND'; end if;
  if v.revealed or me.tier in ('deluxe','vip') then return v.viewer; end if;
  if me.last_free_reveal is distinct from current_date then
    update profiles set last_free_reveal = current_date where id = me.id;
  else
    perform _charge(me.id, 'reveal_viewer', null);
  end if;
  update profile_views set revealed = true where viewer = v.viewer and viewed = me.id;
  return v.viewer;
end $$;
