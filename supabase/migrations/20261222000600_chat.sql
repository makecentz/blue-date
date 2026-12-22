-- Unmatching closes access for both participants without deleting moderation evidence.
alter table public.matches add column unmatched_at timestamptz;
create or replace function public.can_message(mid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.matches m where m.id=mid and m.unmatched_at is null
   and auth.uid() in (m.user_a,m.user_b)
   and public.is_approved(m.user_a) and public.is_approved(m.user_b)
   and not exists(select from public.blocks b where (b.blocker,b.blocked)
     in ((m.user_a,m.user_b),(m.user_b,m.user_a))))
$$;
create function public.blue_date_unmatch(mid uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 update public.matches set unmatched_at=now()
 where id=mid and auth.uid() in (user_a,user_b) and public.can_message(mid);
 if not found then raise exception 'NOT_FOUND'; end if;
end $$;
revoke execute on function public.blue_date_unmatch(uuid) from public,anon;
grant execute on function public.blue_date_unmatch(uuid) to authenticated;
alter policy "my matches" on public.matches using (auth.uid() in (user_a,user_b) and public.can_message(id));
alter policy "read match messages" on public.messages using (public.can_message(match_id));

alter table public.messages add unique(match_id,id),
 add column reply_to bigint,
 add column media_key text,
 add column media_type text check (media_type in ('image/jpeg','image/gif','audio/webm','audio/mp4','audio/ogg')),
 add check ((media_key is null)=(media_type is null)),
 add constraint blue_date_reply_fk foreign key(match_id,reply_to) references public.messages(match_id,id);
alter policy "send message" on public.messages with check (
 sender=auth.uid() and gift is null and media_key is null and public.can_message(match_id));

-- Personal settings are never readable by a conversation partner.
create table public.blue_date_chat_settings (
 match_id uuid not null references public.matches on delete cascade,
 member uuid not null references public.profiles on delete cascade,
 pinned boolean not null default false,
 archived boolean not null default false,
 seen_at timestamptz,
 primary key(match_id,member)
);
alter table public.blue_date_chat_settings enable row level security;
create policy "own chat settings" on public.blue_date_chat_settings for all to authenticated
 using (member=auth.uid() and public.can_message(match_id))
 with check (member=auth.uid() and public.can_message(match_id));

-- Read receipts, incoming media consent and typing status are shared in this match only.
create table public.blue_date_chat_presence (
 match_id uuid not null references public.matches on delete cascade,
 member uuid not null references public.profiles on delete cascade,
 accept_media boolean not null default false,
 read_at timestamptz,
 typing_until timestamptz,
 primary key(match_id,member)
);
alter table public.blue_date_chat_presence enable row level security;
create policy "shared chat presence" on public.blue_date_chat_presence for select to authenticated
 using (public.can_message(match_id));
create policy "my chat presence" on public.blue_date_chat_presence for all to authenticated
 using (member=auth.uid() and public.can_message(match_id))
 with check (member=auth.uid() and public.can_message(match_id));

create table public.blue_date_chat_reactions (
 match_id uuid not null,
 message_id bigint not null,
 member uuid not null references public.profiles on delete cascade,
 reaction text check (reaction in ('heart','laugh','like','star')),
 foreign key(match_id,message_id) references public.messages(match_id,id) on delete cascade,
 primary key(match_id,message_id,member)
);
alter table public.blue_date_chat_reactions enable row level security;
create policy "shared reactions" on public.blue_date_chat_reactions for select to authenticated
 using (public.can_message(match_id));
create policy "my reactions" on public.blue_date_chat_reactions for all to authenticated
 using (member=auth.uid() and public.can_message(match_id))
 with check (member=auth.uid() and public.can_message(match_id));

revoke all on public.blue_date_chat_settings, public.blue_date_chat_presence, public.blue_date_chat_reactions from public, anon, authenticated;
grant select,insert,update on public.blue_date_chat_settings, public.blue_date_chat_presence, public.blue_date_chat_reactions to authenticated;
grant all on public.blue_date_chat_settings, public.blue_date_chat_presence, public.blue_date_chat_reactions to service_role;
alter publication supabase_realtime add table public.blue_date_chat_presence, public.blue_date_chat_reactions;

-- Only server actions write media. Always re-check consent and blocks at insert.
insert into storage.buckets (id,name,public) values ('blue-date-chat','blue-date-chat',false);
create function public.blue_date_message_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare partner uuid;
begin
 select case when user_a=new.sender then user_b else user_a end into partner
 from public.matches where id=new.match_id and new.sender in (user_a,user_b) and unmatched_at is null;
 if partner is null or not public.is_approved(partner) or not public.is_approved(new.sender)
  or exists(select from public.blocks b where (b.blocker,b.blocked) in ((new.sender,partner),(partner,new.sender)))
 then raise exception 'BLOCKED'; end if;
 if new.media_key is not null and not exists (
   select from public.blue_date_chat_presence where match_id=new.match_id and member=partner and accept_media
 ) then raise exception 'CONSENT_REQUIRED'; end if;
 return new;
end $$;
revoke execute on function public.blue_date_message_guard() from public,anon,authenticated;
create trigger blue_date_chat_guard before insert on public.messages
 for each row execute function public.blue_date_message_guard();

-- One row per inbox thread, regardless of how busy any one conversation is.
create function public.blue_date_inbox() returns table(
 match_id uuid, partner uuid, matched_at timestamptz, last_text text, last_sender uuid,
 last_at timestamptz, pinned boolean, archived boolean, seen_at timestamptz
) language sql stable security invoker set search_path='' as $$
 select m.id,case when m.user_a=auth.uid() then m.user_b else m.user_a end,
 m.created_at, latest.body, latest.sender, latest.created_at,
 coalesce(s.pinned,false),coalesce(s.archived,false),s.seen_at
 from public.matches m
 left join public.blue_date_chat_settings s on s.match_id=m.id and s.member=auth.uid()
 left join lateral (
   select body,sender,created_at from public.messages where match_id=m.id
   order by created_at desc,id desc limit 1
 ) latest on true
 where auth.uid() in (m.user_a,m.user_b)
 order by coalesce(s.pinned,false) desc, coalesce(latest.created_at,m.created_at) desc
$$;
revoke execute on function public.blue_date_inbox() from public,anon;
grant execute on function public.blue_date_inbox() to authenticated;

-- Signalling only. No call recordings. Relay credentials are issued separately.
create table public.blue_date_calls (
 match_id uuid primary key references public.matches on delete cascade,
 session_id uuid not null default gen_random_uuid(),
 caller uuid not null references public.profiles on delete cascade,
 video boolean not null,
 offer text check (length(offer) between 1 and 30000),
 answer text check (length(answer) between 1 and 30000),
 expires_at timestamptz not null
);
alter table public.blue_date_calls enable row level security;
revoke all on public.blue_date_calls from public,anon,authenticated;
grant select on public.blue_date_calls to authenticated;
grant all on public.blue_date_calls to service_role;
create policy "read call in active chat" on public.blue_date_calls for select to authenticated
 using (public.can_message(match_id));
alter publication supabase_realtime add table public.blue_date_calls;
create function public.blue_date_call(mid uuid, operation text, call_id uuid, description text, camera boolean)
 returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.can_message(mid) then raise exception 'NOT_FOUND'; end if;
 if operation='offer' and description is not null then
  insert into public.blue_date_calls as c (match_id,session_id,caller,video,offer,expires_at)
    values(mid,call_id,auth.uid(),camera,description,now()+interval '45 seconds')
  on conflict(match_id) do update set session_id=excluded.session_id,caller=excluded.caller,
   video=excluded.video,offer=excluded.offer,answer=null,expires_at=excluded.expires_at
   where c.expires_at<now();
 elsif operation='answer' and description is not null then
  update public.blue_date_calls set answer=description,expires_at=now()+interval '1 hour'
   where match_id=mid and session_id=call_id and caller<>auth.uid() and answer is null and expires_at>now();
 elsif operation='end' then
  update public.blue_date_calls set offer=null,answer=null,expires_at=now()
   where match_id=mid and session_id=call_id;
 else raise exception 'INVALID_ACTION';
 end if;
 if not found then raise exception 'NO_ACTIVE_CALL'; end if;
end $$;
revoke execute on function public.blue_date_call(uuid,text,uuid,text,boolean) from public,anon;
grant execute on function public.blue_date_call(uuid,text,uuid,text,boolean) to authenticated;
select cron.schedule('blue-date-expire-calls','*/5 * * * *','delete from public.blue_date_calls where expires_at<now()');
