-- BPNY online: database setup for Supabase.
-- Run this whole file once in Supabase > SQL Editor > New query > Run.
-- Safe to read first. It creates tables, security rules and a few functions.
-- Nothing here touches your existing hub, which stays in the browser.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ============ tables ============
create table if not exists public.admins (
  uid uuid primary key            -- the Supabase Auth user id of each admin (you add yourself in step 2)
);

create table if not exists public.athletes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  group_label text check (group_label is null or char_length(group_label) <= 80),
  parent_name text check (parent_name is null or char_length(parent_name) <= 120),
  consent_given boolean not null default false,   -- parent/guardian consent recorded by the admin
  consent_date date,
  consent_note text check (consent_note is null or char_length(consent_note) <= 500),
  active boolean not null default true,
  code_hash text,                                  -- sha-256 of the login code; the code itself is never stored
  code_made_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists athletes_code_hash_uq on public.athletes(code_hash) where code_hash is not null;

create table if not exists public.device_links (   -- which browser sessions are signed in as which athlete
  uid uuid primary key,
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists device_links_athlete_idx on public.device_links(athlete_id);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  steps jsonb not null,            -- [{ "drill": "saccade-trainer", "settings": { "optLevel": "3" } }, ...]
  note text check (note is null or char_length(note) <= 500),
  start_date date,
  due_date date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists assignments_athlete_idx on public.assignments(athlete_id);

create table if not exists public.results (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  assignment_id uuid references public.assignments(id) on delete set null,
  step int,
  drill text not null check (char_length(drill) <= 80),
  payload jsonb not null,          -- what the drill reported (level, accuracy, extras)
  meta jsonb,                      -- screen size, estimated refresh rate, browser (for judging comparability)
  client_ts timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists results_athlete_idx on public.results(athlete_id, created_at desc);

create table if not exists public.redeem_attempts (  -- used only to slow down code guessing
  id bigserial primary key,
  uid uuid,
  ok boolean not null,
  at timestamptz not null default now()
);
create index if not exists redeem_attempts_at_idx on public.redeem_attempts(at);

-- ============ who is admin ============
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.admins a where a.uid = auth.uid());
$$;

-- ============ row level security ============
alter table public.admins enable row level security;
alter table public.athletes enable row level security;
alter table public.device_links enable row level security;
alter table public.assignments enable row level security;
alter table public.results enable row level security;
alter table public.redeem_attempts enable row level security;

drop policy if exists admin_read_admins on public.admins;
create policy admin_read_admins on public.admins for select to authenticated using (public.is_admin());

drop policy if exists admin_all_athletes on public.athletes;
create policy admin_all_athletes on public.athletes for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all_links on public.device_links;
create policy admin_all_links on public.device_links for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all_assignments on public.assignments;
create policy admin_all_assignments on public.assignments for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all_results on public.results;
create policy admin_all_results on public.results for all to authenticated using (public.is_admin()) with check (public.is_admin());
-- redeem_attempts: no policy at all, so nobody can read it through the API.

-- Athletes get NO direct table access. They only use the functions below.
-- (Lists its own tables rather than "all tables in schema public", so running this file again later cannot
-- remove the access that later files grant on their tables.)
revoke all on public.admins, public.athletes, public.device_links, public.assignments, public.results, public.redeem_attempts
  from anon, authenticated;
grant select, insert, update, delete on public.athletes, public.assignments, public.results, public.device_links to authenticated;
grant select on public.admins to authenticated;

-- ============ helpers ============
create or replace function public._norm_code(p text) returns text
language sql immutable as $$ select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')); $$;

create or replace function public._hash_code(p text) returns text
language sql immutable set search_path = public, extensions, pg_temp as $$
  select encode(extensions.digest(public._norm_code(p), 'sha256'), 'hex');
$$;

create or replace function public._make_code() returns text
language plpgsql volatile set search_path = public, extensions, pg_temp as $$
declare
  alpha constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   -- no 0 O 1 I L
  b bytea := extensions.gen_random_bytes(12);
  s text := '';
  i int;
begin
  for i in 0..11 loop
    s := s || substr(alpha, 1 + (get_byte(b, i) % 31), 1);
    if i in (3, 7) then s := s || '-'; end if;
  end loop;
  return s;
end $$;

-- ============ admin functions ============
create or replace function public.admin_create_athlete(
  p_name text, p_group text, p_parent text, p_consent boolean, p_consent_date date, p_consent_note text
) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_code text; v_id uuid; v_try int := 0;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  loop
    v_code := public._make_code(); v_try := v_try + 1;
    begin
      insert into public.athletes(name, group_label, parent_name, consent_given, consent_date, consent_note, code_hash, code_made_at)
      values (trim(p_name), nullif(trim(coalesce(p_group,'')),''), nullif(trim(coalesce(p_parent,'')),''),
              coalesce(p_consent,false), case when coalesce(p_consent,false) then coalesce(p_consent_date, current_date) end,
              nullif(trim(coalesce(p_consent_note,'')),''), public._hash_code(v_code), now())
      returning id into v_id;
      exit;
    exception when unique_violation then
      if v_try > 5 then raise; end if;
    end;
  end loop;
  return jsonb_build_object('id', v_id, 'code', v_code);
end $$;

create or replace function public.admin_reset_code(p_athlete uuid) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_code text; v_try int := 0;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  loop
    v_code := public._make_code(); v_try := v_try + 1;
    begin
      update public.athletes set code_hash = public._hash_code(v_code), code_made_at = now() where id = p_athlete;
      if not found then raise exception 'athlete not found'; end if;
      exit;
    exception when unique_violation then
      if v_try > 5 then raise; end if;
    end;
  end loop;
  delete from public.device_links where athlete_id = p_athlete;    -- signs out every device using the old code
  return jsonb_build_object('id', p_athlete, 'code', v_code);
end $$;

-- ============ athlete functions (the only way athletes reach data) ============
create or replace function public.redeem_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_uid uuid := auth.uid(); v_a public.athletes%rowtype; v_fail_uid int; v_fail_all int;
begin
  if v_uid is null then raise exception 'sign in first' using errcode = '28000'; end if;
  if random() < 0.05 then delete from public.redeem_attempts where at < now() - interval '7 days'; end if;
  select count(*) into v_fail_uid from public.redeem_attempts where uid = v_uid and not ok and at > now() - interval '15 minutes';
  select count(*) into v_fail_all from public.redeem_attempts where not ok and at > now() - interval '10 minutes';
  if v_fail_uid >= 8 or v_fail_all >= 100 then
    return jsonb_build_object('ok', false, 'reason', 'too_many_tries');
  end if;
  select * into v_a from public.athletes where code_hash = public._hash_code(p_code) and length(public._norm_code(p_code)) = 12;
  if not found then
    insert into public.redeem_attempts(uid, ok) values (v_uid, false);
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;
  insert into public.redeem_attempts(uid, ok) values (v_uid, true);
  if not v_a.active then return jsonb_build_object('ok', false, 'reason', 'inactive'); end if;
  if not v_a.consent_given then return jsonb_build_object('ok', false, 'reason', 'no_consent'); end if;
  insert into public.device_links(uid, athlete_id) values (v_uid, v_a.id)
    on conflict (uid) do update set athlete_id = excluded.athlete_id, last_seen = now();
  return jsonb_build_object('ok', true, 'athlete_id', v_a.id, 'name', v_a.name);
end $$;

create or replace function public._my_athlete() returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select d.athlete_id from public.device_links d join public.athletes a on a.id = d.athlete_id
  where d.uid = auth.uid() and a.active and a.consent_given;
$$;

create or replace function public.my_profile() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select jsonb_build_object('athlete_id', a.id, 'name', a.name)
                   from public.athletes a where a.id = public._my_athlete()), 'null'::jsonb);
$$;

create or replace function public.my_assignments() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'title', s.title, 'steps', s.steps, 'note', s.note,
    'start_date', s.start_date, 'due_date', s.due_date, 'created_at', s.created_at,
    'done_steps', coalesce((select jsonb_agg(distinct r.step) from public.results r where r.assignment_id = s.id and r.step is not null), '[]'::jsonb)
  ) order by s.created_at desc), '[]'::jsonb)
  from public.assignments s
  where s.athlete_id = public._my_athlete() and s.active
    and (s.start_date is null or s.start_date <= current_date);
$$;

create or replace function public.my_recent_results(p_limit int default 15) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) from (
    select r.drill, r.payload, r.created_at from public.results r
    where r.athlete_id = public._my_athlete() order by r.created_at desc limit least(greatest(p_limit, 1), 50)
  ) x;
$$;

create or replace function public.submit_result(
  p_assignment uuid, p_step int, p_drill text, p_payload jsonb, p_meta jsonb, p_client_ts timestamptz
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ath uuid := public._my_athlete(); v_id uuid; v_today int;
begin
  if v_ath is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  if p_drill is null or char_length(p_drill) > 80 or p_payload is null then return jsonb_build_object('ok', false, 'reason', 'bad_data'); end if;
  if pg_column_size(p_payload) > 50000 or (p_meta is not null and pg_column_size(p_meta) > 5000) then
    return jsonb_build_object('ok', false, 'reason', 'too_large');
  end if;
  select count(*) into v_today from public.results where athlete_id = v_ath and created_at > now() - interval '1 day';
  if v_today >= 300 then return jsonb_build_object('ok', false, 'reason', 'limit'); end if;
  if p_assignment is not null and not exists (select 1 from public.assignments where id = p_assignment and athlete_id = v_ath) then
    p_assignment := null; p_step := null;
  end if;
  insert into public.results(athlete_id, assignment_id, step, drill, payload, meta, client_ts)
  values (v_ath, p_assignment, p_step, p_drill, p_payload, p_meta, p_client_ts) returning id into v_id;
  update public.device_links set last_seen = now() where uid = auth.uid();
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- ============ who may call which function ============
revoke all on function public.is_admin() from public, anon;
revoke all on function public._norm_code(text), public._hash_code(text), public._make_code(), public._my_athlete() from public, anon, authenticated;
revoke all on function public.admin_create_athlete(text, text, text, boolean, date, text) from public, anon;
revoke all on function public.admin_reset_code(uuid) from public, anon;
revoke all on function public.redeem_code(text) from public, anon;
revoke all on function public.my_profile() from public, anon;
revoke all on function public.my_assignments() from public, anon;
revoke all on function public.my_recent_results(int) from public, anon;
revoke all on function public.submit_result(uuid, int, text, jsonb, jsonb, timestamptz) from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_create_athlete(text, text, text, boolean, date, text) to authenticated;
grant execute on function public.admin_reset_code(uuid) to authenticated;
grant execute on function public.redeem_code(text) to authenticated;
grant execute on function public.my_profile() to authenticated;
grant execute on function public.my_assignments() to authenticated;
grant execute on function public.my_recent_results(int) to authenticated;
grant execute on function public.submit_result(uuid, int, text, jsonb, jsonb, timestamptz) to authenticated;
