-- Memberships bought through Google Play. Coins reuse the ledger, keyed by Google order.
create table public.blue_date_play_subscriptions (
  token text primary key check (length(token) between 10 and 2000),
  member uuid not null references public.profiles on delete cascade,
  product text not null,
  entitled boolean not null,
  expires_at timestamptz,
  -- Set when Google issues a new token for the same membership.
  replaced boolean not null default false,
  updated_at timestamptz not null default now()
);
create index blue_date_play_member on public.blue_date_play_subscriptions(member);
alter table public.blue_date_play_subscriptions enable row level security;
revoke all on public.blue_date_play_subscriptions from public, anon, authenticated;
grant select, insert, update, delete on public.blue_date_play_subscriptions to service_role;

create function public.blue_date_play_tier(uid uuid) returns text
language sql stable security invoker set search_path = '' as $$
  select case when bool_or(product like 'vip%') then 'vip' when count(*) > 0 then 'deluxe' end
  from public.blue_date_play_subscriptions where member = uid and entitled and not replaced
$$;

-- Lets the billing pages link a member to the store they bought from. Never returns the token.
create function public.blue_date_my_play() returns text
language sql stable security definer set search_path = '' as $$
  select product from public.blue_date_play_subscriptions
  where member = auth.uid() and entitled and not replaced order by updated_at desc limit 1
$$;

-- Stores what Google reports, then updates the tier and the plan's coins together. Safe to repeat.
create function public.blue_date_apply_play_subscription(
  purchase text, owner_id uuid, item text, is_entitled boolean, expires timestamptz,
  order_ref text, linked text, plan_coins int, plan_months int, fallback_tier text
) returns text language plpgsql security invoker set search_path = '' as $$
declare had_access boolean; current_tier text;
begin
  perform pg_advisory_xact_lock(hashtextextended('blue-date-play:' || owner_id, 0));
  had_access := public.blue_date_play_tier(owner_id) is not null;
  insert into public.blue_date_play_subscriptions as s (token, member, product, entitled, expires_at)
    values (purchase, owner_id, item, is_entitled, expires)
    on conflict (token) do update set product = excluded.product, entitled = excluded.entitled,
      expires_at = excluded.expires_at, updated_at = now()
    where s.member = owner_id;
  if not found then raise exception 'WRONG_MEMBER'; end if;
  if linked is not null then
    update public.blue_date_play_subscriptions set replaced = true where token = linked and member = owner_id;
  end if;
  if is_entitled and order_ref is not null
    and not exists (select from public.coin_ledger where ref = order_ref) then
    perform public.credit_coins(owner_id, plan_coins,
      case when item like 'vip%' then 'plan_vip_monthly' else 'plan_deluxe_monthly' end, order_ref);
    if plan_months > 1 then
      perform public.schedule_allowances(owner_id, order_ref, expires - make_interval(months => plan_months));
    end if;
  end if;
  current_tier := public.blue_date_play_tier(owner_id);
  -- Leave members alone if Google Play never gave them access.
  if current_tier is not null or had_access then
    update public.profiles set tier = coalesce(current_tier, fallback_tier, 'free') where id = owner_id;
  end if;
  return current_tier;
end $$;

revoke execute on function public.blue_date_play_tier(uuid), public.blue_date_my_play(),
  public.blue_date_apply_play_subscription(text,uuid,text,boolean,timestamptz,text,text,int,int,text)
  from public, anon, authenticated;
grant execute on function public.blue_date_play_tier(uuid),
  public.blue_date_apply_play_subscription(text,uuid,text,boolean,timestamptz,text,text,int,int,text) to service_role;
grant execute on function public.blue_date_my_play() to authenticated;
