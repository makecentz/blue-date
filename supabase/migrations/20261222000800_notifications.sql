-- Blue Date notification preferences only. Read activity from source rows so blocks,
-- unmatches and cancelled plans are respected without storing copies of private content.
create table public.blue_date_alert_settings (
  member_id uuid primary key references public.profiles on delete cascade,
  channels text[] not null default '{likes,matches,messages,views,plans,events}' check (
    channels <@ array['likes','matches','messages','views','plans','events'] and cardinality(channels)<=6
  ),
  quiet boolean not null default false,
  quiet_from time not null default '22:00',
  quiet_until time not null default '07:00',
  time_zone text not null default 'UTC' check(length(time_zone) between 1 and 64),
  digest text not null default 'off' check (digest in ('off','daily','weekly')),
  last_digest timestamptz,
  read_through timestamptz,
  check (not quiet or quiet_from<>quiet_until)
);
alter table public.blue_date_alert_settings enable row level security;
revoke all on public.blue_date_alert_settings from public,anon,authenticated;
grant select on public.blue_date_alert_settings to authenticated,service_role;
grant update(last_digest) on public.blue_date_alert_settings to service_role;
create policy "Personal Blue Date preferences" on public.blue_date_alert_settings for select to authenticated
  using(member_id=(select auth.uid()) and public.is_approved((select auth.uid())));

create index blue_date_likes_recent on public.likes(likee,created_at desc);
create index blue_date_views_recent on public.profile_views(viewed,viewed_at desc);
create index blue_date_matches_partner on public.matches(user_b);

create function public.blue_date_save_alerts(chosen text[], silence boolean, starts time, ends time, zone_name text, frequency text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_approved(auth.uid()) or not exists(select from pg_catalog.pg_timezone_names where name=zone_name) then
    raise exception 'INVALID_SETTINGS';
  end if;
  insert into public.blue_date_alert_settings(member_id,channels,quiet,quiet_from,quiet_until,time_zone,digest)
  values(auth.uid(),chosen,silence,starts,ends,zone_name,frequency)
  on conflict(member_id) do update set channels=excluded.channels,quiet=excluded.quiet,
    quiet_from=excluded.quiet_from,quiet_until=excluded.quiet_until,time_zone=excluded.time_zone,digest=excluded.digest;
end $$;
create function public.blue_date_mark_seen() returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_approved(auth.uid()) then raise exception 'UNAVAILABLE'; end if;
  insert into public.blue_date_alert_settings(member_id,read_through) values(auth.uid(),now())
    on conflict(member_id) do update set read_through=excluded.read_through;
end $$;

-- Internal projection. Deliberately omit identities on anonymous likes and visits,
-- message text, private image locations, event venues and the other person's availability.
create function public.blue_date_notifications_for(uid uuid)
returns table(category text, label text, destination text, happened_at timestamptz)
language sql stable security definer set search_path='' as $$
  with active as (
    select m.id,m.created_at,m.paid_open,p.id as partner,p.display_name
    from public.matches m join public.profiles p on p.id=case when m.user_a=uid then m.user_b else m.user_a end
    where uid in (m.user_a,m.user_b) and m.unmatched_at is null and p.status='approved'
      and not exists(select from public.blocks b where (b.blocker,b.blocked) in ((uid,p.id),(p.id,uid)))
  ), source as (
    select 'likes'::text as kind,case when l.kind='super' then 'Someone sent a Super Like' else 'Someone liked your profile' end as title,
      '/likes'::text as href,l.created_at as ts
    from public.likes l where l.likee=uid and l.kind in ('like','super') and public.is_approved(l.liker)
      and not exists(select from public.blocks b where (b.blocker,b.blocked) in ((uid,l.liker),(l.liker,uid)))
    union all
    select 'views','Someone viewed your profile','/viewed',v.viewed_at
    from public.profile_views v where v.viewed=uid and public.is_approved(v.viewer)
      and not exists(select from public.blocks b where (b.blocker,b.blocked) in ((uid,v.viewer),(v.viewer,uid)))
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
revoke all on function public.blue_date_notifications_for(uuid) from public,anon,authenticated;

create function public.blue_date_notifications() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'member',auth.uid(),'seen',s.read_through,
    'muted',coalesce(s.quiet and case when s.quiet_from < s.quiet_until
      then clock.local_time >= s.quiet_from and clock.local_time < s.quiet_until
      else clock.local_time >= s.quiet_from or clock.local_time < s.quiet_until end,false),
    'items',coalesce((select jsonb_agg(f order by f.happened_at desc,f.category,f.destination)
      from public.blue_date_notifications_for(auth.uid()) f),'[]'::jsonb)
  )
  from (select auth.uid() as id) me left join public.blue_date_alert_settings s on s.member_id=me.id
    cross join lateral (select (now() at time zone coalesce(s.time_zone,'UTC'))::time as local_time) clock
  where public.is_approved(me.id)
$$;

-- Never expose another member's activity or latest digest through the Data API.
create function public.blue_date_digest_queue()
returns table(member_id uuid,frequency text,total bigint,previous timestamptz)
language sql stable security definer set search_path='' as $$
  select s.member_id,s.digest,counts.total,s.last_digest
    from public.blue_date_alert_settings s
    cross join lateral (select (now() at time zone s.time_zone)::time as local_time) clock
    cross join lateral (select count(*) as total from public.blue_date_notifications_for(s.member_id) f where
      f.happened_at > greatest(s.read_through,s.last_digest,now()-case s.digest when 'daily' then interval '1 day' else interval '7 days' end)) counts
    where s.digest<>'off' and public.is_approved(s.member_id) and counts.total>0
      and (s.last_digest is null or s.last_digest<=now()-case s.digest when 'daily' then interval '1 day' else interval '7 days' end)
      and not (s.quiet and case when s.quiet_from < s.quiet_until
        then clock.local_time >= s.quiet_from and clock.local_time < s.quiet_until
        else clock.local_time >= s.quiet_from or clock.local_time < s.quiet_until end)
    order by s.last_digest nulls first,s.member_id limit 20
$$;
revoke all on function public.blue_date_digest_queue() from public,anon,authenticated;
grant execute on function public.blue_date_digest_queue() to service_role;
revoke execute on function public.blue_date_mark_seen(),public.blue_date_notifications(),public.blue_date_save_alerts(text[],boolean,time,time,text,text) from public,anon;
grant execute on function public.blue_date_mark_seen(),public.blue_date_notifications(),public.blue_date_save_alerts(text[],boolean,time,time,text,text) to authenticated;
