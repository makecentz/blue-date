-- Count reservations only. No prompts, outputs or conversation data.
create table public.blue_date_assistant_usage (
  member uuid primary key references public.profiles on delete cascade,
  usage_day date not null,
  attempts int not null,
  requested_at timestamptz not null
);
alter table public.blue_date_assistant_usage enable row level security;
revoke all on public.blue_date_assistant_usage from public, anon, authenticated;
grant select, insert, update, delete on public.blue_date_assistant_usage to service_role;

-- Hard daily caps on provider requests, including failed attempts.
create function public.blue_date_assistant_reserve(uid uuid) returns boolean
language plpgsql security invoker set search_path='' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  member_limit int;
begin
  select case tier when 'vip' then 25 when 'deluxe' then 12 else 4 end into member_limit
    from public.profiles where id=uid and status='approved';
  if member_limit is null then return false; end if;
  perform pg_advisory_xact_lock(682147919);
  delete from public.blue_date_assistant_usage where usage_day < today;
  if coalesce((select sum(attempts) from public.blue_date_assistant_usage),0) >= 180 then return false; end if;
  insert into public.blue_date_assistant_usage as u(member,usage_day,attempts,requested_at)
  values(uid,today,1,now())
  on conflict(member) do update set attempts=u.attempts+1,requested_at=now()
    where u.attempts<member_limit and u.requested_at<=now()-interval '12 seconds';
  return found;
end $$;
revoke execute on function public.blue_date_assistant_reserve(uuid) from public,anon,authenticated;
grant execute on function public.blue_date_assistant_reserve(uuid) to service_role;
