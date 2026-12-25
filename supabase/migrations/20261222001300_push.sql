-- Per-device web push subscriptions are sensitive. No Data API access for members.
create table public.blue_date_push_devices (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles on delete cascade,
  endpoint text unique not null check(length(endpoint) between 20 and 1800),
  p256dh text not null check(length(p256dh) = 87),
  auth_key text not null check(length(auth_key) = 22),
  notified_through timestamptz not null default now()
);
create index blue_date_push_member on public.blue_date_push_devices(member_id);
alter table public.blue_date_push_devices enable row level security;
revoke all on public.blue_date_push_devices from public,anon,authenticated;
grant select,delete,update(notified_through) on public.blue_date_push_devices to service_role;

create function public.blue_date_subscribe_push(owner_id uuid,url text,device_key text,device_auth text)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform 1 from public.profiles where id=owner_id and status='approved' for update;
  if not found then raise exception 'UNAVAILABLE'; end if;
  if exists(select from public.blue_date_push_devices where member_id=owner_id and endpoint=url) then return; end if;
  if (select count(*) from public.blue_date_push_devices where member_id=owner_id)>=5 then raise exception 'DEVICE_LIMIT'; end if;
  insert into public.blue_date_push_devices(member_id,endpoint,p256dh,auth_key)
    values(owner_id,url,device_key,device_auth);
end $$;

-- Only new, unread activity since consent. Use the same filtered feed and
-- quiet hours as the in-app bell. Return no partner names or message bodies.
create function public.blue_date_push_queue()
returns table(id uuid,endpoint text,p256dh text,auth_key text,previous timestamptz,latest timestamptz)
language sql stable security definer set search_path='' as $$
  select d.id,d.endpoint,d.p256dh,d.auth_key,d.notified_through,f.latest
  from public.blue_date_push_devices d
  left join public.blue_date_alert_settings s on s.member_id=d.member_id
  cross join lateral (select (now() at time zone coalesce(s.time_zone,'UTC'))::time as local_time) clock
  cross join lateral (select max(activity.happened_at) as latest
    from public.blue_date_notifications_for(d.member_id) activity) f
  where public.is_approved(d.member_id) and f.latest>greatest(s.read_through,d.notified_through)
    and not coalesce(s.quiet and case when s.quiet_from < s.quiet_until
      then clock.local_time>=s.quiet_from and clock.local_time<s.quiet_until
      else clock.local_time>=s.quiet_from or clock.local_time<s.quiet_until end,false)
  order by d.notified_through,d.id limit 30
$$;
revoke all on function public.blue_date_push_queue(),public.blue_date_subscribe_push(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.blue_date_push_queue(),public.blue_date_subscribe_push(uuid,text,text,text) to service_role;
