-- Service-only fulfillment queue. One credit per invoice month, including retries.
create table public.allowances (
  receipt text primary key, member uuid references public.profiles on delete cascade,
  due timestamptz not null, granted boolean default false
);
alter table public.allowances enable row level security;
grant all on public.allowances to service_role;
create function public.issue_allowances() returns void language plpgsql set search_path=public as $$
declare payment allowances;
begin
  for payment in select * from allowances where due <= now() and not granted for update skip locked loop
    perform credit_coins(payment.member,10,'plan_deluxe_monthly',payment.receipt);
    update allowances set granted=true where receipt=payment.receipt;
  end loop;
end $$;
revoke execute on function public.issue_allowances() from public,anon,authenticated;
grant execute on function public.issue_allowances(),public.credit_coins(uuid,int,text,text) to service_role;
create extension if not exists pg_cron;
select cron.schedule('blue-date-allowances','7 * * * *','select public.issue_allowances()');

create or replace function public.can_message(mid uuid) returns boolean
language sql stable security definer set search_path=public as $$
 select exists(select from matches m where m.id=mid and auth.uid() in (user_a,user_b)
 and is_approved(user_a) and is_approved(user_b)
 and not exists(select from blocks where (blocker,blocked) in ((m.user_a,m.user_b),(m.user_b,m.user_a))))
$$;

alter table public.profiles add column availability text[] not null default '{}'
 check (availability <@ array['Weekday mornings','Weekday afternoons','Weekday evenings','Weekend mornings','Weekend afternoons','Weekend evenings'] and cardinality(availability)<=6);
grant update(availability) on public.profiles to authenticated;
create function public.shared_times() returns table(member uuid, slots text[])
language sql stable security definer set search_path=public as $$
 select p.id,array(select unnest(p.availability) intersect select unnest(me.availability))
 from profiles p join profiles me on me.id=auth.uid()
 where p.status='approved' and me.status='approved' and p.id<>me.id
 and p.availability && me.availability
 and not exists(select from blocks where (blocker,blocked) in ((p.id,me.id),(me.id,p.id)))
$$;
revoke execute on function public.shared_times() from public,anon;
grant execute on function public.shared_times() to authenticated;

create function public.schedule_allowances(uid uuid, invoice text, starts timestamptz)
returns void language sql set search_path=public as $$
 insert into allowances(receipt,member,due)
 select invoice || ':' || n,uid,starts+make_interval(months=>n)
 from generate_series(1,5) n on conflict do nothing
$$;
revoke execute on function public.schedule_allowances(uuid,text,timestamptz) from public,anon,authenticated;
grant execute on function public.schedule_allowances(uuid,text,timestamptz) to service_role;
create or replace function public.buy_timed(action text) returns int
language plpgsql security definer set search_path = public as $$
declare left_over int;
begin
  if action not in ('boost_30m','spotlight_1h','incognito_24h') then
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
create or replace function public.send_gift(mid uuid, gift_kind text, body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not can_message(mid) then raise exception 'NOT_FOUND'; end if;
  if gift_kind not in ('gift_coffee','gift_hard_hat','gift_rose') then raise exception 'BAD_GIFT'; end if;
  perform _charge(auth.uid(), gift_kind, null);
  insert into messages(match_id, sender, body, gift) values (mid, auth.uid(), coalesce(nullif(body,''), 'Sent you a gift'), gift_kind);
end $$;

alter table public.profiles add column staff_role text not null default 'owner'
 check(staff_role in ('owner','moderator','finance','support'));
create table public.staff_log (
 id bigint generated always as identity primary key, actor uuid not null,
 operation text not null, target text not null, note text, created_at timestamptz default now()
);
alter table public.staff_log enable row level security;
grant select,insert on public.staff_log to service_role;
create table public.support_cases (
 id uuid primary key default gen_random_uuid(), member uuid references public.profiles on delete set null,
 topic text not null check(topic in ('Refund','Appeal','Deletion','Privacy','Safety','Support')),
 details text not null check(length(details) between 1 and 1500), response text,
 assigned uuid, created_at timestamptz default now()
);
alter table public.support_cases enable row level security;
grant all on public.support_cases to service_role;
grant select on public.support_cases to authenticated;
grant insert(member,topic,details) on public.support_cases to authenticated;
create policy own_cases on public.support_cases for select to authenticated using(member=auth.uid());
create policy submit_case on public.support_cases for insert to authenticated with check(member=auth.uid());

-- Staff access goes through the MFA and role checks in server actions.
alter policy "own profile" on profiles using(id=auth.uid());
alter policy "creator sees self" on creators using(user_id=auth.uid());
alter policy "own verifications" on trade_verifications using(user_id=auth.uid());
alter policy "creator sees own clicks" on referral_clicks using(exists(select from creators c where c.id=creator_id and c.user_id=auth.uid()));
alter policy "creator sees own commissions" on commissions using(exists(select from creators c where c.id=creator_id and c.user_id=auth.uid()));
drop policy "admins read verifications" on storage.objects;
drop policy "admin reports" on reports;
drop policy "admins read applications" on creator_applications;

-- Stripe sends cumulative refunded amounts. Serialize adjustments per receipt.
create table public.refund_totals (
 receipt text primary key, refunded bigint not null default 0, original_share integer
);
alter table refund_totals enable row level security;
grant all on refund_totals to service_role;
create function public.apply_refund(receipt_id text, commission_id text, paid bigint, returned bigint)
returns void language plpgsql set search_path=public as $$
declare
  prior refund_totals;
  buyer uuid;
  balance int;
  granted_total int;
  adjustment int;
begin
  if paid<=0 or returned>paid then raise exception 'Invalid refund'; end if;
  select user_id into strict buyer from coin_ledger where ref=receipt_id;
  insert into refund_totals(receipt,original_share) values(receipt_id,
    (select commission_cents from commissions where stripe_ref=commission_id))
    on conflict do nothing;
  select * into strict prior from refund_totals where receipt=receipt_id for update;
  if prior.refunded>=returned then return; end if;
  if returned=paid then
    delete from allowances where member=buyer and starts_with(receipt,receipt_id||':') and not granted;
  end if;
  select coins into strict balance from profiles where id=buyer for update;
  select sum(delta) into granted_total from coin_ledger where user_id=buyer
    and (ref=receipt_id or starts_with(ref,receipt_id||':'));
  adjustment:=least(balance, granted_total*returned/paid - granted_total*prior.refunded/paid);
  if adjustment>0 then
    insert into coin_ledger(user_id,delta,reason,ref) values(buyer,-adjustment,'refund','refund:'||receipt_id||':'||returned);
    update profiles set coins=coins-adjustment where id=buyer;
  end if;
  update commissions set commission_cents=coalesce(prior.original_share,commission_cents)*(paid-returned)/paid,
    status=case when returned=paid then 'reversed' else status end
    where stripe_ref=commission_id and status in ('pending','payable');
  update refund_totals set refunded=returned where receipt=receipt_id;
end $$;
revoke execute on function public.apply_refund(text,text,bigint,bigint) from public,anon,authenticated;
grant execute on function public.apply_refund(text,text,bigint,bigint) to service_role;

alter table public.reports add column reviewer uuid references profiles on delete set null;
alter table public.reports add column urgent boolean generated always as (reason in ('underage','scam','harassment')) stored;
revoke insert on reports from authenticated,anon;
grant insert(reporter,reported,reason,details) on reports to authenticated;
