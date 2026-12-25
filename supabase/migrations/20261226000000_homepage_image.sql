-- The owner can replace the homepage picture. Only a path in the public photos
-- bucket is stored, and only the server can upload to the home/ folder.
alter table public.blue_date_homepage add column image text
  check (image ~ '^home/[a-f0-9]{8}-([a-f0-9]{4}-){3}[a-f0-9]{12}\.jpg$');
grant select(image) on public.blue_date_homepage to anon,authenticated;

-- blue_date_publish_copy stays until every deployed version uses this one.
create function public.blue_date_publish_homepage(owner_id uuid, prior_revision integer, heading text, summary text, banner text, picture text)
returns void language plpgsql security definer set search_path='' as $$
begin
  update public.blue_date_homepage set headline=nullif(btrim(heading),''),intro=nullif(btrim(summary),''),
    announcement=nullif(btrim(banner),''),image=picture,revision=revision+1 where singleton and revision=prior_revision;
  if not found then raise exception 'STALE_COPY'; end if;
  insert into public.staff_log(actor,operation,target,note)
    values(owner_id,'publishHomepage','home','Revision '||(prior_revision+1));
end $$;
revoke all on function public.blue_date_publish_homepage(uuid,integer,text,text,text,text) from public,anon,authenticated;
grant execute on function public.blue_date_publish_homepage(uuid,integer,text,text,text,text) to service_role;
