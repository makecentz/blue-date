-- Only the Blue Date server can reserve email sends.
create table public.blue_date_email_requests (
  recipient text not null,
  network text not null,
  requested_at timestamptz not null default now()
);
alter table public.blue_date_email_requests enable row level security;
revoke all on public.blue_date_email_requests from public, anon, authenticated;
grant select, insert, delete on public.blue_date_email_requests to service_role;

create function public.reserve_blue_date_email(recipient_key text, network_key text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  -- Serialize short reservations across serverless instances, never network I/O.
  perform pg_advisory_xact_lock(682147913);
  delete from public.blue_date_email_requests where requested_at < now() - interval '1 hour';
  if exists (select from public.blue_date_email_requests where recipient = recipient_key and requested_at > now() - interval '60 seconds')
    or (select count(*) from public.blue_date_email_requests where recipient = recipient_key) >= 5
    or (select count(*) from public.blue_date_email_requests where network = network_key) >= 20
    or (select count(*) from public.blue_date_email_requests) >= 80
  then return false;
  end if;
  insert into public.blue_date_email_requests(recipient, network) values (recipient_key, network_key);
  return true;
end $$;
revoke execute on function public.reserve_blue_date_email(text,text) from public, anon, authenticated;
grant execute on function public.reserve_blue_date_email(text,text) to service_role;
