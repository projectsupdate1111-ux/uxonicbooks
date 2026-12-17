alter table public.counter_scan_sessions
  add column paired_by uuid references auth.users(id),
  add column paired_at timestamptz;

create or replace function public.counter_scan_join(p_org uuid, p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_session public.counter_scan_sessions;
begin
  if not public.is_org_member(p_org) or not public.org_has_module(p_org, 'erp') then
    raise exception using message = 'forbidden', errcode = '42501';
  end if;
  update public.counter_scan_sessions
  set paired_by = auth.uid(), paired_at = now()
  where org_id = p_org and code = p_code and closed_at is null and expires_at > now()
  returning * into v_session;
  if not found then raise exception using message = 'invalid_or_expired_code', errcode = '22023'; end if;
  return jsonb_build_object('id', v_session.id, 'expires_at', v_session.expires_at);
end $$;

create or replace function public.counter_scan_read(p_session uuid, p_after bigint default 0) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_session public.counter_scan_sessions;
begin
  select * into v_session from public.counter_scan_sessions where id = p_session and owner_id = auth.uid();
  if not found then raise exception using message = 'forbidden', errcode = '42501'; end if;
  return jsonb_build_object(
    'open', v_session.closed_at is null and v_session.expires_at > now(),
    'connected', v_session.paired_by is not null,
    'events', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'product_id', e.product_id) order by e.id)
      from (select id, product_id from public.counter_scan_events where session_id = p_session and id > p_after order by id limit 100) e), '[]'::jsonb));
end $$;

create function public.counter_scan_leave(p_session uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.counter_scan_sessions set paired_by = null, paired_at = null
  where id = p_session and paired_by = auth.uid() and closed_at is null;
end $$;

revoke execute on function public.counter_scan_leave(uuid) from public, anon;
grant execute on function public.counter_scan_leave(uuid) to authenticated;
