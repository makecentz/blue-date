-- The member profile editor is a server-validated write surface. Keep discovery
-- columns separate from private uploads and never expose storage paths in a view.
create function public.blue_date_can_view_profile(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_approved(auth.uid()) and public.is_approved(target) and not exists (
    select 1 from public.blocks where (blocker,blocked) in ((auth.uid(),target),(target,auth.uid()))
  )
$$;
revoke all on function public.blue_date_can_view_profile(uuid) from public,anon;
grant execute on function public.blue_date_can_view_profile(uuid) to authenticated;

create table public.blue_date_profile_details (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  occupation text, industry text, height_cm integer check (height_cm between 90 and 260),
  education text, smoking text, drinking text, religion text, children text, pets text,
  music text, movies text, personality text,
  interests text[] not null default '{}', languages text[] not null default '{}',
  captions jsonb not null default '{}', poll text[] not null default '{}'
    check (cardinality(poll) in (0,3))
);
alter table public.blue_date_profile_details enable row level security;
revoke all on public.blue_date_profile_details from public, anon, authenticated;
grant select on public.blue_date_profile_details to authenticated;
create policy "Blue Date readable details" on public.blue_date_profile_details for select to authenticated
 using (user_id=(select auth.uid()) or public.blue_date_can_view_profile(user_id));

create table public.blue_date_poll_votes (
  user_id uuid references public.blue_date_profile_details on delete cascade,
  voter uuid references public.profiles(id) on delete cascade,
  choice smallint not null check (choice in (1,2)),
  primary key (user_id,voter), check (user_id<>voter)
);
alter table public.blue_date_poll_votes enable row level security;
revoke all on public.blue_date_poll_votes from public, anon, authenticated;
create function public.blue_date_vote(target uuid, answer smallint, question text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.blue_date_can_view_profile(target) then raise exception 'Not visible'; end if;
  perform 1 from public.blue_date_profile_details where user_id=target and poll=question and cardinality(poll)=3 for update;
  if not found then raise exception 'Poll changed'; end if;
  insert into public.blue_date_poll_votes(user_id,voter,choice) values (target,auth.uid(),answer)
    on conflict (user_id,voter) do update set choice=excluded.choice;
end $$;
-- Only the authenticated member may vote. Do not make voter lists visible.
revoke all on function public.blue_date_vote(uuid,smallint,text[]) from public,anon;
grant execute on function public.blue_date_vote(uuid,smallint,text[]) to authenticated;

-- A service-only, atomic edit cannot publish new photos or change a verified trade.
revoke update (display_name,birthdate,gender,interested_in,city,state,bio,photos,works_trade,
  trade,years_in_trade,union_member,schedule,relationship_goal,wants_kids,prompts) on public.profiles from authenticated;
grant insert (availability) on public.profiles to authenticated;
create function public.blue_date_edit_profile(member_id uuid, changes jsonb, details jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare p public.profiles; d public.blue_date_profile_details;
begin
  select * into strict p from public.profiles where id=member_id and status='approved' for update;
  if not (array(select jsonb_array_elements_text(changes->'photos')) <@ p.photos)
    or jsonb_array_length(changes->'photos') not between 1 and 9 then
    raise exception 'Check your approved photos';
  end if;
  p := jsonb_populate_record(p,changes);
  update public.profiles set display_name=p.display_name,city=p.city,state=p.state,bio=p.bio,
    photos=p.photos,interested_in=p.interested_in,availability=p.availability,schedule=p.schedule,
    relationship_goal=p.relationship_goal,wants_kids=p.wants_kids,prompts=p.prompts,updated_at=now()
    where id=member_id;
  d := jsonb_populate_record(null::public.blue_date_profile_details,details);
  if exists(select 1 from public.blue_date_profile_details where user_id=member_id and poll is distinct from d.poll for update) then
    delete from public.blue_date_poll_votes where user_id=member_id;
  end if;
  insert into public.blue_date_profile_details(user_id,occupation,industry,height_cm,education,smoking,
    drinking,religion,children,pets,music,movies,personality,interests,languages,captions,poll)
    values(member_id,d.occupation,d.industry,d.height_cm,d.education,d.smoking,d.drinking,d.religion,
      d.children,d.pets,d.music,d.movies,d.personality,d.interests,d.languages,d.captions,d.poll)
    on conflict(user_id) do update set occupation=d.occupation,industry=d.industry,height_cm=d.height_cm,
      education=d.education,smoking=d.smoking,drinking=d.drinking,religion=d.religion,children=d.children,
      pets=d.pets,music=d.music,movies=d.movies,personality=d.personality,interests=d.interests,
      languages=d.languages,captions=d.captions,poll=d.poll;
end $$;
revoke all on function public.blue_date_edit_profile(uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.blue_date_edit_profile(uuid,jsonb,jsonb) to service_role;

-- Intros and private photos use a separate, nonpublic bucket. Read access goes
-- through short-lived URLs issued after an approval, block and match check.
insert into storage.buckets(id,name,public) values ('blue-date-profiles','blue-date-profiles',false);
create policy "Blue Date upload personal media" on storage.objects for insert to authenticated
 with check(bucket_id='blue-date-profiles' and (storage.foldername(name))[1]=(select auth.uid())::text
  and public.is_approved((select auth.uid())));
create table public.blue_date_profile_media (
  id uuid primary key default gen_random_uuid(), member uuid not null references public.profiles(id) on delete cascade,
  kind text not null check(kind in ('photo','private','video','voice')),
  path text not null unique, status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(), check (split_part(path,'/',1)=member::text)
);
create index blue_date_profile_media_member_idx on public.blue_date_profile_media(member);
create unique index blue_date_profile_intro_idx on public.blue_date_profile_media(member,kind) where kind in ('video','voice');
create table public.blue_date_album_access (
  match_id uuid references public.matches(id) on delete cascade,
  member uuid references public.profiles(id) on delete cascade,
  primary key(match_id,member)
);
alter table public.blue_date_profile_media enable row level security;
alter table public.blue_date_album_access enable row level security;
revoke all on public.blue_date_profile_media,public.blue_date_album_access from public,anon,authenticated;
grant select,insert,update,delete on public.blue_date_profile_details,public.blue_date_profile_media,
 public.blue_date_poll_votes,public.blue_date_album_access to service_role;

create function public.blue_date_moderate_media(item uuid, approved boolean, photo_url text) returns void
language plpgsql security invoker set search_path = '' as $$
declare m public.blue_date_profile_media;
begin
 select * into strict m from public.blue_date_profile_media where id=item and status='pending' for update;
 if m.kind='photo' and approved then
   update public.profiles set photos=array_append(photos,photo_url),updated_at=now()
     where id=m.member and cardinality(photos)<9 and status='approved' and photo_url is not null;
   if not found then raise exception 'Unable to add photo'; end if;
   delete from public.blue_date_profile_media where id=item;
 else
   update public.blue_date_profile_media set status=case when approved then 'approved' else 'rejected' end where id=item;
 end if;
end $$;
revoke all on function public.blue_date_moderate_media(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.blue_date_moderate_media(uuid,boolean,text) to service_role;
