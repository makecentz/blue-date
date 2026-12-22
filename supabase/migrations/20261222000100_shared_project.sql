-- Explicit grants for projects without default Data API privileges.
grant select on public.profiles, public.creators, public.referral_clicks, public.commissions, public.trade_verifications, public.likes, public.matches, public.messages, public.blocks, public.coin_ledger to authenticated;
grant insert on public.trade_verifications, public.messages, public.blocks to authenticated;
grant delete on public.blocks to authenticated;
grant select, insert, update, delete on public.profiles, public.creators, public.referral_clicks, public.commissions, public.trade_verifications, public.likes, public.matches, public.messages, public.blocks, public.coin_ledger, public.stripe_events, public.reports, public.creator_applications to service_role;

create or replace view public.public_profiles with (security_barrier=true) as
  select id, display_name, date_part('year', age(birthdate))::int as age, gender, interested_in,
         city, state, bio, photos, works_trade, trade, years_in_trade, union_member, schedule,
         relationship_goal, wants_kids, prompts, id_verified, trade_verified,
         (tier = 'vip') as is_vip, (boost_until is not null and boost_until > now()) as boosted,
         created_at
  from public.profiles
  where status = 'approved' and public.is_approved(auth.uid());
-- Only install signup routing where both existing store hooks are present.
-- The source marker controls provisioning only. It grants no permissions.
do $setup$
begin
  if not exists (
    select 1 from pg_trigger where tgrelid='auth.users'::regclass
      and tgname='on_auth_user_created_vivlox'
      and tgfoid=to_regprocedure('public.handle_vivlox_customer()')
  ) or not exists (
    select 1 from pg_trigger where tgrelid='auth.users'::regclass
      and tgname='link_existing_orders_after_signup_trigger'
      and tgfoid=to_regprocedure('private.link_existing_orders_after_signup()')
  ) then return; end if;

  create or replace function private.route_blue_date_signup()
  returns trigger language plpgsql set search_path='' as $route$
  begin
    if new.raw_user_meta_data->>'signup_source'='blue-date' then
      new.raw_app_meta_data := coalesce(new.raw_app_meta_data,'{}'::jsonb)
        || jsonb_build_object('signup_source','blue-date');
    end if;
    return new;
  end $route$;
  revoke execute on function private.route_blue_date_signup() from public,anon,authenticated;
  create or replace trigger route_blue_date_signup before insert on auth.users
    for each row execute function private.route_blue_date_signup();
  create or replace trigger link_existing_orders_after_signup_trigger
    after insert or update of email on auth.users for each row
    when ((new.raw_app_meta_data->>'signup_source') is distinct from 'blue-date')
    execute function private.link_existing_orders_after_signup();
  create or replace trigger on_auth_user_created_vivlox
    after insert or update of email on auth.users for each row
    when ((new.raw_app_meta_data->>'signup_source') is distinct from 'blue-date')
    execute function public.handle_vivlox_customer();
end $setup$;
