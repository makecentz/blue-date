-- Owner-authenticated actions call narrow service-only procedures. The only
-- public fields are the three strings intentionally published to the home page.
create table public.blue_date_homepage (
  singleton boolean primary key default true check(singleton),
  revision integer not null default 0 check (revision>=0),
  headline text check (length(headline) between 1 and 72),
  intro text check (length(intro) between 1 and 260),
  announcement text check (length(announcement) between 1 and 128)
);
insert into public.blue_date_homepage(singleton) values(true);

create table public.blue_date_feature_optins (
  member_id uuid primary key references public.profiles on delete cascade,
  opted_at timestamptz not null default now()
);
create table public.blue_date_promotions (
  id uuid primary key,
  actor uuid not null,
  recipient uuid references public.profiles on delete set null,
  kind text not null check(kind in ('coins','feature')),
  amount int not null,
  reason text not null check(length(reason) between 8 and 160),
  awarded_at timestamptz not null default now(),
  feature_until timestamptz,
  withdrawn_at timestamptz,
  check ((kind='coins' and amount in (1,5,10,25) and feature_until is null) or
         (kind='feature' and amount=0 and feature_until is not null)),
  check (recipient<>actor)
);
create index blue_date_promotion_time on public.blue_date_promotions(awarded_at);
create index blue_date_promotion_target on public.blue_date_promotions(recipient,awarded_at);

alter table public.blue_date_homepage enable row level security;
alter table public.blue_date_feature_optins enable row level security;
alter table public.blue_date_promotions enable row level security;
revoke all on public.blue_date_homepage,public.blue_date_feature_optins,public.blue_date_promotions from public,anon,authenticated;
grant select(singleton,headline,intro,announcement) on public.blue_date_homepage to anon,authenticated;
grant select on public.blue_date_feature_optins to authenticated;
grant select on public.blue_date_homepage,public.blue_date_feature_optins,public.blue_date_promotions to service_role;
create policy "Published Blue Date text" on public.blue_date_homepage for select to anon,authenticated using(singleton);
create policy "Own feature permission" on public.blue_date_feature_optins for select to authenticated using(member_id=(select auth.uid()));

create function public.blue_date_feature_permission(enabled boolean)
returns void language plpgsql security definer set search_path='' as $$
declare remaining interval;
begin
  perform 1 from public.profiles where id=auth.uid() and status='approved' and not is_admin for update;
  if not found then raise exception 'UNAVAILABLE'; end if;
  if enabled then
    insert into public.blue_date_feature_optins(member_id) values(auth.uid()) on conflict do nothing;
  else
    delete from public.blue_date_feature_optins where member_id=auth.uid();
    -- Free placements can only begin when no paid boost is running. Keep any
    -- paid time a member subsequently bought, subtracting unspent free time.
    update public.blue_date_promotions set withdrawn_at=now()
      where recipient=auth.uid() and feature_until>now() and withdrawn_at is null
      returning feature_until-now() into remaining;
    if remaining is not null then
      update public.profiles set boost_until=greatest(now(),boost_until-remaining) where id=auth.uid();
    end if;
  end if;
end $$;
revoke all on function public.blue_date_feature_permission(boolean) from public,anon;
grant execute on function public.blue_date_feature_permission(boolean) to authenticated;

create function public.blue_date_publish_copy(owner_id uuid, prior_revision integer, heading text, summary text, banner text)
returns void language plpgsql security definer set search_path='' as $$
begin
  update public.blue_date_homepage set headline=nullif(btrim(heading),''),intro=nullif(btrim(summary),''),
    announcement=nullif(btrim(banner),''),revision=revision+1 where singleton and revision=prior_revision;
  if not found then raise exception 'STALE_COPY'; end if;
  insert into public.staff_log(actor,operation,target,note)
    values(owner_id,'publishHomepage','home','Revision '||(prior_revision+1));
end $$;

create function public.blue_date_award(owner_id uuid, target uuid, action_name text, quantity int, note text, request_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare p public.profiles; ends timestamptz;
begin
  if target=owner_id or action_name not in ('coins','feature') or length(btrim(note)) not between 8 and 160 then
    raise exception 'INVALID_AWARD';
  end if;
  -- Serialize the small, global rolling promotional budget.
  perform pg_advisory_xact_lock(652117420);
  if exists(select from public.blue_date_promotions where id=request_id) then raise exception 'DUPLICATE_AWARD'; end if;
  select * into p from public.profiles where id=target and status='approved' and not is_admin and id_verified for update;
  if not found then raise exception 'INELIGIBLE'; end if;
  if exists(select from public.blue_date_promotions where recipient=target and awarded_at>now()-interval '24 hours') then
    raise exception 'RECENT_AWARD';
  end if;
  if action_name='coins' then
    if quantity not in (1,5,10,25) then raise exception 'INVALID_AWARD'; end if;
    if (select coalesce(sum(amount),0) from public.blue_date_promotions where awarded_at>now()-interval '24 hours')+quantity>100 then
      raise exception 'DAILY_LIMIT';
    end if;
    insert into public.coin_ledger(user_id,delta,reason,ref) values(target,quantity,'promo_credit','promo:'||request_id);
    update public.profiles set coins=coins+quantity where id=target;
  else
    if quantity<>0 or coalesce(p.boost_until>now(),false) or coalesce(p.incognito_until>now(),false)
       or not exists (select from public.blue_date_feature_optins where member_id=target)
       or exists(select from public.blue_date_promotions where recipient=target and kind='feature' and awarded_at>now()-interval '7 days')
    then raise exception 'FEATURE_UNAVAILABLE'; end if;
    if (select count(*) from public.blue_date_promotions where kind='feature' and awarded_at>now()-interval '24 hours')>=10 then
      raise exception 'DAILY_LIMIT';
    end if;
    ends:=now()+interval '1 hour';
    update public.profiles set boost_until=ends where id=target;
  end if;
  insert into public.blue_date_promotions(id,actor,recipient,kind,amount,reason,feature_until)
    values(request_id,owner_id,target,action_name,quantity,btrim(note),ends);
  insert into public.staff_log(actor,operation,target,note)
    values(owner_id,case action_name when 'coins' then 'promotionalCoins' else 'complimentaryFeature' end,
      target::text,case action_name when 'coins' then quantity||' coins' else '1 hour' end||' — '||btrim(note));
end $$;

create function public.blue_date_business_report() returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'members',(select count(*) from public.profiles where status='approved' and not is_admin),
    'deluxe',(select count(*) from public.profiles where status='approved' and tier='deluxe' and not is_admin),
    'vip',(select count(*) from public.profiles where status='approved' and tier='vip' and not is_admin),
    'verified',(select count(*) from public.profiles where status='approved' and id_verified and not is_admin),
    'pending',(select count(*) from public.profiles where status='pending' and not is_admin),
    'reports',(select count(*) from public.reports where status='open'),
    'urgent',(select count(*) from public.reports where status='open' and urgent),
    'safety',(select count(*) from public.support_cases where topic='Safety' and response is null),
    'banned',(select count(*) from public.profiles where status='banned' and not is_admin),
    'sold',(select coalesce(sum(delta),0) from public.coin_ledger where reason like 'purchase_%' and created_at>=now()-interval '30 days'),
    'refunds',(select coalesce(sum(refunded),0) from public.refund_totals),
    'commission_due',(select coalesce(sum(commission_cents),0) from public.commissions where status in ('pending','payable') and available_at<=now()),
    'commission_held',(select coalesce(sum(commission_cents),0) from public.commissions where status in ('pending','payable') and available_at>now()),
    'commission_paid',(select coalesce(sum(commission_cents),0) from public.commissions where status='paid'),
    'credits',(select coalesce(sum(amount),0) from public.blue_date_promotions where awarded_at>now()-interval '24 hours'),
    'features',(select count(*) from public.blue_date_promotions where kind='feature' and awarded_at>now()-interval '24 hours')
  )
$$;
revoke all on function public.blue_date_publish_copy(uuid,integer,text,text,text),public.blue_date_award(uuid,uuid,text,int,text,uuid),public.blue_date_business_report() from public,anon,authenticated;
grant execute on function public.blue_date_publish_copy(uuid,integer,text,text,text),public.blue_date_award(uuid,uuid,text,int,text,uuid),public.blue_date_business_report() to service_role;
