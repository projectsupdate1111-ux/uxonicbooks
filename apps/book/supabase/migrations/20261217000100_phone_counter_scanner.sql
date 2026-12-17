-- Pair a phone with one open counter bill. Only the counter owner can read scans.
create table public.counter_scan_sessions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  owner_id uuid not null references auth.users(id),
  code text not null unique check (code ~ '^[0-9]{6}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '4 hours'),
  closed_at timestamptz
);

create table public.counter_scan_events (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.counter_scan_sessions(id) on delete cascade,
  product_id uuid not null references public.products(id),
  created_at timestamptz not null default now()
);
create index counter_scan_events_session_id_id on public.counter_scan_events(session_id, id);
alter table public.counter_scan_sessions enable row level security;
alter table public.counter_scan_events enable row level security;
revoke all on public.counter_scan_sessions, public.counter_scan_events from public, anon, authenticated;

create function public.counter_scan_open(p_org uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_session public.counter_scan_sessions; v_code text;
begin
  if not public.has_permission(p_org, 'billing.documents.create') or not public.instant_bill_allowed(p_org) then
    raise exception using message = 'forbidden', errcode = '42501';
  end if;
  -- A random six digit code is short enough to enter on the phone. Expired codes can be reused.
  delete from public.counter_scan_sessions where expires_at < now() - interval '1 day';
  loop
    v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');
    begin
      insert into public.counter_scan_sessions(org_id, owner_id, code)
      values (p_org, auth.uid(), v_code) returning * into v_session;
      exit;
    exception when unique_violation then null;
    end;
  end loop;
  return jsonb_build_object('id', v_session.id, 'code', v_session.code, 'expires_at', v_session.expires_at);
end $$;

create function public.counter_scan_join(p_org uuid, p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_session public.counter_scan_sessions;
begin
  if not public.is_org_member(p_org) or not public.org_has_module(p_org, 'erp') then
    raise exception using message = 'forbidden', errcode = '42501';
  end if;
  select * into v_session from public.counter_scan_sessions
  where org_id = p_org and code = p_code and closed_at is null and expires_at > now();
  if not found then raise exception using message = 'invalid_or_expired_code', errcode = '22023'; end if;
  return jsonb_build_object('id', v_session.id, 'expires_at', v_session.expires_at);
end $$;

create function public.counter_scan_add(p_org uuid, p_session uuid, p_barcode text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_session public.counter_scan_sessions; v_product public.products;
begin
  if not public.is_org_member(p_org) or not public.org_has_module(p_org, 'erp') then
    raise exception using message = 'forbidden', errcode = '42501';
  end if;
  select * into v_session from public.counter_scan_sessions
  where id = p_session and org_id = p_org and closed_at is null and expires_at > now() for update;
  if not found then raise exception using message = 'session_closed', errcode = '22023'; end if;
  select * into v_product from public.products
  where org_id = p_org and is_active and barcode = btrim(p_barcode) limit 1;
  if not found then raise exception using message = 'barcode_not_found', errcode = '22023'; end if;
  insert into public.counter_scan_events(session_id, product_id) values (p_session, v_product.id);
  return jsonb_build_object('name', v_product.name);
end $$;

create function public.counter_scan_read(p_session uuid, p_after bigint default 0) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_session public.counter_scan_sessions;
begin
  select * into v_session from public.counter_scan_sessions where id = p_session and owner_id = auth.uid();
  if not found then raise exception using message = 'forbidden', errcode = '42501'; end if;
  return jsonb_build_object('open', v_session.closed_at is null and v_session.expires_at > now(),
    'events', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'product_id', e.product_id) order by e.id)
      from (select id, product_id from public.counter_scan_events where session_id = p_session and id > p_after order by id limit 100) e), '[]'::jsonb));
end $$;

create function public.counter_scan_close(p_session uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.counter_scan_sessions set closed_at = now()
  where id = p_session and owner_id = auth.uid() and closed_at is null;
end $$;

revoke execute on function public.counter_scan_open(uuid), public.counter_scan_join(uuid,text),
  public.counter_scan_add(uuid,uuid,text), public.counter_scan_read(uuid,bigint),
  public.counter_scan_close(uuid) from public, anon;
grant execute on function public.counter_scan_open(uuid), public.counter_scan_join(uuid,text),
  public.counter_scan_add(uuid,uuid,text), public.counter_scan_read(uuid,bigint),
  public.counter_scan_close(uuid) to authenticated;
