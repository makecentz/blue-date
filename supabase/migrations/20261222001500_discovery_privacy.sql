-- Revoking a contact exclusion must never restore old private photo consent.
create function blue_date_private.clear_album_consent() returns trigger
language plpgsql security definer set search_path='' as $$
declare contact public.blue_date_hidden_contacts;
begin
 if tg_op='DELETE' then contact:=old; else contact:=new; end if;
 delete from public.blue_date_album_access a
 using public.matches m, blue_date_private.identities i
 where i.email_key=contact.email_key and m.user_a=least(contact.member,i.member)
   and m.user_b=greatest(contact.member,i.member) and a.match_id=m.id;
 return null;
end $$;
revoke all on function blue_date_private.clear_album_consent() from public,anon,authenticated,service_role;
create trigger blue_date_contact_album_cleanup after insert or delete on public.blue_date_hidden_contacts
 for each row execute function blue_date_private.clear_album_consent();

-- Choose eligible people before applying the response limit. Favorites and
-- previous decisions must not disappear behind the newest thousand profiles.
create function public.blue_date_discover(saved boolean default false)
returns setof public.public_profiles language sql stable security invoker set search_path='' as $$
 select p.* from public.public_profiles p
 join public.profiles me on me.id=(select auth.uid()) and p.id<>me.id
 left join public.blue_date_favorites f on f.member_id=me.id and f.target_id=p.id
 where case when saved then f.target_id is not null
   else p.gender=any(me.interested_in) and me.gender=any(p.interested_in)
     and not exists(select from public.likes l where l.liker=me.id and l.likee=p.id)
     and not exists(select from public.matches m where m.user_a=least(p.id,me.id) and m.user_b=greatest(p.id,me.id))
   end
 order by case when saved then f.created_at end desc nulls last,p.boosted desc,p.is_vip desc,p.created_at desc,p.id
$$;

create function public.blue_date_has_pass() returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select from public.likes l join public.public_profiles p on p.id=l.likee
  where l.liker=(select auth.uid()) and l.kind='pass'
  and not exists(select from public.matches m where m.user_a=least(l.liker,l.likee) and m.user_b=greatest(l.liker,l.likee)))
$$;

-- Only charge for restoring a still-visible profile. Serialize concurrent
-- requests from the same account so each pass is removed at most once.
create or replace function public.rewind() returns uuid
language plpgsql security definer set search_path='' as $$
declare me public.profiles; target uuid;
begin
 select * into me from public.profiles where id=auth.uid() and status='approved' for update;
 select l.likee into target from public.likes l join public.public_profiles p on p.id=l.likee
  where l.liker=me.id and l.kind='pass'
    and not exists(select from public.matches m where m.user_a=least(me.id,l.likee) and m.user_b=greatest(me.id,l.likee))
  order by l.created_at desc,l.likee limit 1;
 if target is null then raise exception 'NOTHING_TO_UNDO'; end if;
 if me.tier='free' then perform public._charge(me.id,'rewind',null); end if;
 delete from public.likes where liker=me.id and likee=target and kind='pass';
 if not found then raise exception 'NOTHING_TO_UNDO'; end if;
 return target;
end $$;
revoke all on function public.blue_date_discover(boolean),public.blue_date_has_pass(),public.rewind() from public,anon;
grant execute on function public.blue_date_discover(boolean),public.blue_date_has_pass(),public.rewind() to authenticated;
