-- Chat is a membership benefit: both people in a match need Deluxe or VIP.
-- can_message still decides whether a match is open. It controls history,
-- unmatching and existing date plans. can_chat decides who can send something new.
create function public.can_chat(mid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select public.can_message(mid) and exists(select from public.matches m where m.id=mid
   and public.is_paid(m.user_a) and public.is_paid(m.user_b))
$$;

-- Lets the app explain who needs to upgrade, for the caller's open matches only.
create function public.blue_date_chat_access()
returns table(mid uuid, self_paid boolean, partner_paid boolean)
language sql stable security definer set search_path='' as $$
 select m.id, public.is_paid(auth.uid()),
   public.is_paid(case when m.user_a=auth.uid() then m.user_b else m.user_a end)
 from public.matches m where auth.uid() in (m.user_a,m.user_b) and public.can_message(m.id)
$$;
revoke all on function public.can_chat(uuid),public.blue_date_chat_access() from public,anon;
grant execute on function public.can_chat(uuid),public.blue_date_chat_access() to authenticated;

alter policy "send message" on public.messages with check (
 sender=auth.uid() and gift is null and media_key is null and public.can_chat(match_id));
alter policy "my reactions" on public.blue_date_chat_reactions
 with check (member=auth.uid() and public.can_chat(match_id));

create or replace function public.send_gift(mid uuid, gift_kind text, body text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not can_message(mid) then raise exception 'NOT_FOUND'; end if;
  if not can_chat(mid) then raise exception 'MEMBERSHIP_REQUIRED'; end if;
  if gift_kind not in ('gift_coffee','gift_hard_hat','gift_rose') then raise exception 'BAD_GIFT'; end if;
  perform _charge(auth.uid(), gift_kind, null);
  insert into messages(match_id, sender, body, gift) values (mid, auth.uid(), coalesce(nullif(body,''), 'Sent you a gift'), gift_kind);
end $$;

-- Attachments are inserted by the server, so their membership check lives here.
create or replace function public.blue_date_message_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare partner uuid;
begin
 select case when user_a=new.sender then user_b else user_a end into partner
 from public.matches where id=new.match_id and new.sender in (user_a,user_b) and unmatched_at is null;
 if partner is null or not public.is_approved(partner) or not public.is_approved(new.sender)
  or exists(select from blue_date_private.exclusions b where (b.blocker,b.blocked) in ((new.sender,partner),(partner,new.sender)))
 then raise exception 'BLOCKED'; end if;
 if new.media_key is not null then
  if not (public.is_paid(new.sender) and public.is_paid(partner)) then raise exception 'MEMBERSHIP_REQUIRED'; end if;
  if not exists (
    select from public.blue_date_chat_presence where match_id=new.match_id and member=partner and accept_media
  ) then raise exception 'CONSENT_REQUIRED'; end if;
 end if;
 return new;
end $$;

-- Ending a call stays available if a membership lapses during it.
create or replace function public.blue_date_call(mid uuid, operation text, call_id uuid, description text, camera boolean)
 returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.can_message(mid) then raise exception 'NOT_FOUND'; end if;
 if operation is distinct from 'end' and not public.can_chat(mid) then raise exception 'MEMBERSHIP_REQUIRED'; end if;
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

-- Invitations carry a personal note, so sending one follows the chat rule.
-- Responding to or cancelling an existing plan does not.
create or replace function public.blue_date_invite(mid uuid, idea text, place text, starts timestamptz)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.can_message(mid) or not exists(select from public.blue_date_community_settings where key='date_invites' and enabled) then
    raise exception 'UNAVAILABLE';
  end if;
  if not public.can_chat(mid) then raise exception 'MEMBERSHIP_REQUIRED'; end if;
  if starts <= now() or starts > now()+interval '180 days' then raise exception 'INVALID_TIME'; end if;
  perform 1 from public.matches where id=mid for update;
  if exists (select from public.blue_date_plans where match_id=mid and status='pending' and starts_at>now()) then
    raise exception 'PENDING_INVITE';
  end if;
  if (select count(*) from public.blue_date_plans where match_id=mid and inviter=auth.uid() and created_at>now()-interval '24 hours')>=5 then
    raise exception 'INVITE_LIMIT';
  end if;
  insert into public.blue_date_plans(match_id,inviter,activity,venue,starts_at) values(mid,auth.uid(),btrim(idea),btrim(place),starts);
  insert into public.messages(match_id,sender,body) values(mid,auth.uid(),'I sent a date invitation. Open Date plans to see the details and respond.');
end $$;

-- A Direct Hello is one paid opener. It cannot be repeated to chat without a membership.
create or replace function public.direct_hello(target uuid, body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); mid uuid;
begin
  if not is_approved(me) or not is_approved(target) or me = target then raise exception 'NOT_FOUND'; end if;
  if exists (select 1 from blue_date_private.exclusions where (blocker = target and blocked = me) or (blocker = me and blocked = target))
    or exists (select 1 from matches where user_a = least(me, target) and user_b = greatest(me, target) and unmatched_at is not null) then
    raise exception 'BLOCKED';
  end if;
  perform _charge(me, 'direct_hello', null);
  insert into matches(user_a, user_b, paid_open) values (least(me, target), greatest(me, target), true)
    on conflict (user_a, user_b) do nothing
    returning id into mid;
  -- Raising also returns the coins charged above.
  if mid is null then raise exception 'ALREADY_CONNECTED'; end if;
  insert into messages(match_id, sender, body) values (mid, me, body);
  return mid;
end $$;
