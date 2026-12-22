-- Keep hidden identities and messages out of the browser until a reveal.
create or replace function public.get_likers()
returns table(liker uuid,revealed boolean,kind text,note text,created_at timestamptz,display_name text,age int,city text,state text,trade text,photo text)
language sql stable security definer set search_path='' as $$
 select case when r.ok then p.id end,r.ok,l.kind,case when r.ok then l.note end,l.created_at,
 case when r.ok then p.display_name end,case when r.ok then p.age end,
 case when r.ok then p.city end,case when r.ok then p.state end,
 case when r.ok then p.trade end,case when r.ok then p.photos[1] end
 from public.likes l join public.public_profiles p on p.id=l.liker
 cross join lateral (select (l.revealed or public.is_paid(auth.uid())) as ok) r
 where l.likee=auth.uid() and l.kind in ('like','super')
 and not exists(select from public.likes b where b.liker=auth.uid() and b.likee=l.liker)
 order by (l.kind='super') desc,l.created_at desc limit 100
$$;

create or replace function public.get_viewers()
returns table(viewer uuid,revealed boolean,viewed_at timestamptz,display_name text,age int,city text,state text,trade text,photo text,free_reveal_available boolean)
language sql stable security definer set search_path='' as $$
 select case when r.ok then p.id end,r.ok,v.viewed_at,
 case when r.ok then p.display_name end,case when r.ok then p.age end,
 case when r.ok then p.city end,case when r.ok then p.state end,
 case when r.ok then p.trade end,case when r.ok then p.photos[1] end,
 me.last_free_reveal is distinct from current_date
 from public.profile_views v join public.public_profiles p on p.id=v.viewer
 join public.profiles me on me.id=v.viewed
 cross join lateral (select (v.revealed or public.is_paid(auth.uid())) as ok) r
 where v.viewed=auth.uid() order by v.viewed_at desc limit 100
$$;

create function public.blue_date_history()
returns table(viewer uuid,revealed boolean,viewed_at timestamptz,display_name text,age int,city text,state text,trade text,photo text)
language sql stable security definer set search_path='' as $$
 select p.id,true,v.viewed_at,p.display_name,p.age,p.city,p.state,p.trade,p.photos[1]
 from public.profile_views v join public.public_profiles p on p.id=v.viewed
 where v.viewer=auth.uid() order by v.viewed_at desc limit 100
$$;
revoke all on function public.blue_date_history() from public,anon;
grant execute on function public.blue_date_history() to authenticated;
