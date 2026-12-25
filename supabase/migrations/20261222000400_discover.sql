-- Private bookmarks, saved searches and opt-in activity for Blue Date only.
create table public.blue_date_favorites (
 member_id uuid references public.profiles on delete cascade,
 target_id uuid references public.profiles on delete cascade,
 created_at timestamptz not null default now(),
 primary key(member_id,target_id), check(member_id<>target_id)
);
create table public.blue_date_searches (
 member_id uuid references public.profiles on delete cascade,
 name text check(length(name) between 1 and 48),
 filters jsonb not null check(jsonb_typeof(filters)='object' and octet_length(filters::text)<=4096),
 primary key(member_id,name)
);
create table public.blue_date_presence (
 member_id uuid primary key references public.profiles on delete cascade,
 show_activity boolean not null default false,
 last_seen timestamptz not null default now(),
 available_until timestamptz
);
alter table public.blue_date_favorites enable row level security;
alter table public.blue_date_searches enable row level security;
alter table public.blue_date_presence enable row level security;
revoke all on public.blue_date_favorites,public.blue_date_searches,public.blue_date_presence from public,anon,authenticated;
grant select,delete,insert on public.blue_date_favorites,public.blue_date_searches to authenticated;
grant update(filters) on public.blue_date_searches to authenticated;
grant select on public.blue_date_presence to authenticated;
grant select,insert,update,delete on public.blue_date_favorites,public.blue_date_searches,public.blue_date_presence to service_role;
create policy bookmark_read on public.blue_date_favorites for select to authenticated using (member_id=(select auth.uid()));
create policy bookmark_write on public.blue_date_favorites for insert to authenticated
 with check (member_id=(select auth.uid()) and exists(select from public.public_profiles where id=target_id));
create policy bookmark_remove on public.blue_date_favorites for delete to authenticated using (member_id=(select auth.uid()));
create policy private_searches on public.blue_date_searches for all to authenticated
 using (member_id=(select auth.uid())) with check(member_id=(select auth.uid()) and public.is_approved((select auth.uid())));
create policy own_presence on public.blue_date_presence for select to authenticated using(member_id=(select auth.uid()));

-- Blocked members are excluded in both directions, including direct profile URLs.
create or replace view public.public_profiles with (security_barrier=true) as
 select id, display_name, date_part('year',age(birthdate))::int as age, gender, interested_in,
        city,state,bio,photos,works_trade,trade,years_in_trade,union_member,schedule,
        relationship_goal,wants_kids,prompts,id_verified,trade_verified,
        (tier='vip') as is_vip,(boost_until is not null and boost_until>now()) as boosted,created_at
 from public.profiles p where status='approved' and public.is_approved((select auth.uid()))
 and not exists (select from public.blocks b where (b.blocker,b.blocked) in ((auth.uid(),p.id),(p.id,auth.uid())));

-- Never return exact timestamps. A member can announce a free evening independently of activity.
create function public.blue_date_activity() returns table(member_id uuid,online boolean,recent boolean,available boolean)
language sql stable security definer set search_path='' as $$
 select a.member_id, a.show_activity and a.last_seen>now()-interval '3 minutes',
 a.show_activity and a.last_seen>now()-interval '1 day',coalesce(a.available_until>now(),false)
 from public.blue_date_presence a join public.public_profiles p on p.id=a.member_id
 where (a.show_activity or a.available_until>now()) and not p.is_vip
 and not exists(select from public.profiles m where m.id=a.member_id and m.incognito_until>now())
$$;
revoke execute on function public.blue_date_activity() from public,anon;
grant execute on function public.blue_date_activity() to authenticated;

create or replace function public.like_profile(target uuid, like_kind text default 'like', like_note text default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare me public.profiles;
begin
 select * into me from public.profiles where id=auth.uid() for update;
 if me.status is distinct from 'approved' then raise exception 'NOT_APPROVED'; end if;
 if target=me.id or not exists(select from public.public_profiles where id=target) then raise exception 'BLOCKED'; end if;
 if like_kind not in ('like','super','pass') then raise exception 'BAD_KIND'; end if;
 if like_kind='like' and me.tier='free' and
 (select count(*) from public.likes where liker=me.id and kind in ('like','super') and created_at>=date_trunc('day',now()))>=25
 then raise exception 'DAILY_LIMIT'; end if;
 if like_kind='super' then perform public._charge(me.id,'super_like',null); end if;
 insert into public.likes(liker,likee,kind,note) values(me.id,target,like_kind,like_note)
 on conflict(liker,likee) do update set kind=excluded.kind,note=excluded.note,created_at=now();
 return exists(select from public.matches where user_a=least(me.id,target) and user_b=greatest(me.id,target));
end $$;
