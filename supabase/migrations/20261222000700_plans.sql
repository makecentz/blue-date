-- Blue Date community tools. No changes to shared authentication or storefront objects.
create table public.blue_date_community_settings (
  key text primary key check (key in ('date_invites','rsvps','event_publishing')),
  enabled boolean not null default true
);
insert into public.blue_date_community_settings(key) values ('date_invites'),('rsvps'),('event_publishing');
create table public.blue_date_city_holds (
  city text not null check (length(city) between 1 and 80 and city = lower(btrim(city))),
  state text not null check (state ~ '^[A-Z]{2}$'),
  primary key(city,state)
);
create table public.blue_date_plans (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches on delete cascade,
  inviter uuid not null references public.profiles on delete cascade,
  activity text not null check (length(btrim(activity)) between 2 and 80),
  venue text not null check (length(btrim(venue)) between 3 and 160),
  starts_at timestamptz not null,
  status text not null default 'pending' check(status in ('pending','accepted','cancelled','declined')),
  created_at timestamptz not null default now()
);
create index blue_date_plans_match_idx on public.blue_date_plans(match_id,starts_at);
create unique index blue_date_plans_unique_time on public.blue_date_plans(match_id,starts_at) where status in ('pending','accepted');

create table public.blue_date_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 3 and 90),
  description text not null check (length(btrim(description)) between 10 and 600),
  venue text not null check (length(btrim(venue)) between 3 and 160),
  city text not null check (length(btrim(city)) between 1 and 80),
  state text not null check (state ~ '^[A-Z]{2}$'),
  starts_at timestamptz not null, capacity int not null check (capacity between 2 and 1000),
  cancelled boolean not null default false,
  created_at timestamptz not null default now()
);
create index blue_date_events_start_idx on public.blue_date_events(starts_at);
create table public.blue_date_rsvps (
  event_id uuid not null references public.blue_date_events on delete cascade,
  member uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key(event_id,member)
);
create index blue_date_rsvps_member_idx on public.blue_date_rsvps(member);
alter table public.blue_date_community_settings enable row level security;
alter table public.blue_date_city_holds enable row level security;
alter table public.blue_date_plans enable row level security;
alter table public.blue_date_events enable row level security;
alter table public.blue_date_rsvps enable row level security;

revoke all on public.blue_date_community_settings,public.blue_date_city_holds,public.blue_date_plans,public.blue_date_events,public.blue_date_rsvps from public,anon,authenticated;
grant select on public.blue_date_community_settings,public.blue_date_plans,public.blue_date_events,public.blue_date_rsvps to authenticated;
grant select on public.blue_date_community_settings,public.blue_date_city_holds,public.blue_date_plans,public.blue_date_events,public.blue_date_rsvps to service_role;
create policy "Community switches" on public.blue_date_community_settings for select to authenticated using (public.is_approved((select auth.uid())));
create policy "Active match plans" on public.blue_date_plans for select to authenticated using (public.can_message(match_id));
create policy "Member events" on public.blue_date_events for select to authenticated using (public.is_approved((select auth.uid())));
create policy "Own event bookings" on public.blue_date_rsvps for select to authenticated using (member=(select auth.uid()) and public.is_approved((select auth.uid())));

create function public.blue_date_city_open(city_name text,state_code text) returns boolean
language sql stable security definer set search_path='' as $$
  select not exists (select from public.blue_date_city_holds where city=lower(btrim(city_name)) and state=upper(btrim(state_code)))
$$;

-- Select only active matches and intersected availability. Never disclose unilateral schedules.
create function public.blue_date_plan_matches()
returns table(mid uuid, person uuid, display_name text, photo text, slots text[])
language sql stable security definer set search_path='' as $$
  select m.id, p.id, p.display_name, p.photos[1], array(select unnest(p.availability) intersect select unnest(me.availability))
    from public.matches m
    join public.profiles me on me.id=auth.uid()
    join public.profiles p on p.id=case when m.user_a=me.id then m.user_b else m.user_a end
    where me.id in (m.user_a,m.user_b) and public.can_message(m.id)
    order by m.created_at desc
$$;

create function public.blue_date_invite(mid uuid, idea text, place text, starts timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.can_message(mid) or not exists(select from public.blue_date_community_settings where key='date_invites' and enabled) then
    raise exception 'UNAVAILABLE';
  end if;
  if starts <= now() or starts > now()+interval '180 days' then raise exception 'INVALID_TIME'; end if;
  perform 1 from public.matches where id=mid for update;
  if exists (select from public.blue_date_plans where match_id=mid and status='pending' and starts_at>now()) then
    raise exception 'PENDING_INVITE';
  end if;
  if (select count(*) from public.blue_date_plans where match_id=mid and inviter=auth.uid() and created_at>now()-interval '24 hours')>=5 then
    raise exception 'INVITE_LIMIT';
  end if;
  insert into public.blue_date_plans(match_id,inviter,activity,venue,starts_at) values(mid,auth.uid(),btrim(idea),btrim(place),starts);
  insert into public.messages(match_id,sender,body) values(mid,auth.uid(),'I sent a date invitation. Open Date plans to see the details and respond.');
end $$;

create function public.blue_date_respond(plan_id uuid, decision text)
returns void language plpgsql security definer set search_path='' as $$
declare mid uuid;
begin
  update public.blue_date_plans set status=decision
    where id=plan_id and starts_at>now() and public.can_message(match_id)
    and ((status='pending' and inviter<>auth.uid() and decision in ('accepted','declined'))
      or (decision='cancelled' and (status='accepted' or (status='pending' and inviter=auth.uid()))))
    returning match_id into mid;
  if not found then raise exception 'UNAVAILABLE'; end if;
  insert into public.messages(match_id,sender,body) values(mid,auth.uid(),
    case decision when 'accepted' then 'I accepted your date invitation.' when 'declined' then 'I declined your date invitation.' else 'I cancelled our date plan.' end);
end $$;

-- Only counts and the caller's own attendance are available to members.
create function public.blue_date_event_totals() returns table(event_id uuid,reserved bigint,attending boolean)
language sql stable security definer set search_path='' as $$
  select r.event_id,count(*),bool_or(r.member=auth.uid()) from public.blue_date_rsvps r
    join public.blue_date_events e on e.id=r.event_id
    where public.is_approved(auth.uid()) and e.starts_at > now()-interval '1 day'
    group by r.event_id
$$;
create function public.blue_date_rsvp(eid uuid, going boolean) returns void
language plpgsql security definer set search_path='' as $$
declare capacity_limit int;
begin
  if not public.is_approved(auth.uid()) then raise exception 'UNAVAILABLE'; end if;
  if going is false then
    delete from public.blue_date_rsvps where event_id=eid and member=auth.uid();
    return;
  end if;
  if going is null or not exists(select from public.blue_date_community_settings where key='rsvps' and enabled) then raise exception 'UNAVAILABLE'; end if;
  select capacity into capacity_limit from public.blue_date_events where id=eid and not cancelled and starts_at>now() for update;
  if not found then raise exception 'UNAVAILABLE'; end if;
  if exists(select from public.blue_date_rsvps where event_id=eid and member=auth.uid()) then return; end if;
  if (select count(*) from public.blue_date_rsvps where event_id=eid)>=capacity_limit then raise exception 'EVENT_FULL'; end if;
  insert into public.blue_date_rsvps(event_id,member) values(eid,auth.uid());
end $$;

revoke execute on function public.blue_date_city_open(text,text),public.blue_date_plan_matches(),public.blue_date_invite(uuid,text,text,timestamptz),public.blue_date_respond(uuid,text),public.blue_date_event_totals(),public.blue_date_rsvp(uuid,boolean) from public,anon;
grant execute on function public.blue_date_city_open(text,text),public.blue_date_plan_matches(),public.blue_date_invite(uuid,text,text,timestamptz),public.blue_date_respond(uuid,text),public.blue_date_event_totals(),public.blue_date_rsvp(uuid,boolean) to authenticated;
grant execute on function public.blue_date_city_open(text,text) to service_role;

-- This RPC is service-only. The caller authenticates staff, checks role and assurance, and supplies their verified ID.
create function public.blue_date_community_admin(actor_id uuid, operation_name text, payload jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare ref text;
begin
  case operation_name
    when 'publishEvent' then
      if not exists (select from public.blue_date_community_settings where key='event_publishing' and enabled) then raise exception 'PUBLISH_PAUSED'; end if;
      if (payload->>'starts_at')::timestamptz<=now() then raise exception 'INVALID_TIME'; end if;
      insert into public.blue_date_events(title,description,venue,city,state,starts_at,capacity)
        values(payload->>'title',payload->>'description',payload->>'venue',payload->>'city',payload->>'state',(payload->>'starts_at')::timestamptz,(payload->>'capacity')::int) returning id::text into ref;
    when 'cancelEvent' then
      update public.blue_date_events set cancelled=true where id=(payload->>'id')::uuid and not cancelled and starts_at>now() returning id::text into ref;
    when 'setCommunityFeature' then
      update public.blue_date_community_settings set enabled=(payload->>'enabled')::boolean where key=payload->>'key' returning key into ref;
    when 'holdCity' then
      insert into public.blue_date_city_holds(city,state) values(lower(payload->>'city'),payload->>'state') on conflict do nothing returning city||', '||state into ref;
    when 'openCity' then
      delete from public.blue_date_city_holds where city=lower(payload->>'city') and state=payload->>'state' returning city||', '||state into ref;
    else raise exception 'UNAVAILABLE';
  end case;
  if ref is null then raise exception 'UNAVAILABLE'; end if;
  insert into public.staff_log(actor,operation,target,note) values(actor_id,operation_name,ref,coalesce(payload->>'title',payload->>'enabled',''));
end $$;
revoke execute on function public.blue_date_community_admin(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.blue_date_community_admin(uuid,text,jsonb) to service_role;

create function public.blue_date_enforce_city() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if not public.blue_date_city_open(new.city,new.state) then raise exception 'CITY_PAUSED'; end if;
  return new;
end $$;
revoke execute on function public.blue_date_enforce_city() from public,anon,authenticated;
create trigger blue_date_check_city before insert on public.profiles for each row execute function public.blue_date_enforce_city();

create function public.blue_date_community_metrics() returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'members',(select count(*) from public.profiles where not is_admin),
    'approved',(select count(*) from public.profiles where status='approved' and not is_admin),
    'paid',(select count(*) from public.profiles where status='approved' and not is_admin and tier in ('deluxe','vip')),
    'new_members',(select count(*) from public.profiles where created_at>=now()-interval '30 days' and not is_admin),
    'matches',(select count(*) from public.matches where created_at>=now()-interval '30 days'),
    'messages',(select count(*) from public.messages where created_at>=now()-interval '30 days'),
    'plans',(select count(*) from public.blue_date_plans where created_at>=now()-interval '30 days' and status='accepted'),
    'rsvps',(select count(*) from public.blue_date_rsvps where created_at>=now()-interval '30 days'),
    'cities',(select jsonb_agg(t) from (
      select lower(btrim(city)) as city,upper(state) as state,count(*) as members,count(*) filter(where created_at>=now()-interval '30 days') as recent
      from public.profiles where status='approved' and not is_admin group by 1,2 order by 3 desc,1,2 limit 10
    ) t)
  )
$$;
revoke execute on function public.blue_date_community_metrics() from public,anon,authenticated;
grant execute on function public.blue_date_community_metrics() to service_role;
