-- Blue Date: only signed-in members may call RPCs; trigger function is not callable
revoke execute on function public.buy_timed(text), public.can_message(uuid), public.direct_hello(uuid, text),
  public.get_likers(), public.get_viewers(), public.in_match(uuid), public.is_admin(), public.is_approved(uuid),
  public.is_paid(uuid), public.like_profile(uuid, text, text), public.record_view(uuid),
  public.reveal_liker(timestamptz), public.reveal_viewer(timestamptz), public.rewind(),
  public.send_gift(uuid, text, text) from public, anon;
grant execute on function public.buy_timed(text), public.can_message(uuid), public.direct_hello(uuid, text),
  public.get_likers(), public.get_viewers(), public.in_match(uuid), public.is_admin(), public.is_approved(uuid),
  public.is_paid(uuid), public.like_profile(uuid, text, text), public.record_view(uuid),
  public.reveal_liker(timestamptz), public.reveal_viewer(timestamptz), public.rewind(),
  public.send_gift(uuid, text, text) to authenticated, service_role;
revoke execute on function public.handle_like() from public, anon, authenticated;
alter function public.coin_cost(text) set search_path = public;
