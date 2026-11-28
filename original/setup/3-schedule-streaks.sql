-- BPNY online, update 1: saved workouts, calendar scheduling, streak %, badges and rewards.
-- Run this whole file once in Supabase > SQL Editor > New query > Run, AFTER 1-schema.sql and 2-make-me-admin.sql.
-- It only ADDS things. It does not delete or change any athlete, assignment or result you already have.
-- It is safe to run again. If you ever re-run 1-schema.sql, run this file again afterwards.

-- ============ calendar: a scheduled session is an assignment with a date ============
alter table public.assignments add column if not exists session_date date;
create index if not exists assignments_athlete_date_idx on public.assignments(athlete_id, session_date);

-- ============ tables ============
create table if not exists public.workouts (          -- saved bundles of drills that the admin paints onto the calendar
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  note text check (note is null or char_length(note) <= 500),
  steps jsonb not null check (jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) between 1 and 30),
  created_at timestamptz not null default now()
);

create table if not exists public.rewards (           -- optional real-world reward text per badge, written by the admin
  badge_key text primary key check (badge_key in ('s5', 's10', 's20', 'w80', 'w100', 'lvl')),
  reward_text text check (reward_text is null or char_length(reward_text) <= 200)
);

create table if not exists public.badges_earned (
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  badge_key text not null check (badge_key in ('s5', 's10', 's20', 'w80', 'w100', 'lvl')),
  earned_at timestamptz not null default now(),
  reward_given boolean not null default false,
  reward_given_at timestamptz,
  primary key (athlete_id, badge_key)
);

-- ============ row level security: admin only (athletes use the functions below) ============
alter table public.workouts enable row level security;
alter table public.rewards enable row level security;
alter table public.badges_earned enable row level security;

drop policy if exists admin_all_workouts on public.workouts;
create policy admin_all_workouts on public.workouts for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all_rewards on public.rewards;
create policy admin_all_rewards on public.rewards for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists admin_all_badges on public.badges_earned;
create policy admin_all_badges on public.badges_earned for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.workouts, public.rewards, public.badges_earned from anon, authenticated;
grant select, insert, update, delete on public.workouts, public.rewards, public.badges_earned to authenticated;

-- ============ helpers (not callable from the web) ============
-- A session is done when every drill in it has at least one saved result.
create or replace function public._session_done(p_id uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((
    select jsonb_array_length(a.steps) > 0 and
      (select count(distinct r.step) from public.results r
        where r.assignment_id = a.id and r.step is not null and r.step >= 0 and r.step < jsonb_array_length(a.steps))
      = jsonb_array_length(a.steps)
    from public.assignments a where a.id = p_id
  ), false);
$$;

-- Streak = scheduled sessions completed / scheduled sessions, over the last 28 days. Never resets.
-- Only days with a scheduled session count. Today's session counts only once it is finished.
create or replace function public._streak(p_ath uuid, p_today date) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with s as (
    select a.session_date, public._session_done(a.id) as done
    from public.assignments a
    where a.athlete_id = p_ath and a.active and a.session_date between p_today - 27 and p_today
  ), c as (select * from s where session_date < p_today or done)
  select jsonb_build_object(
    'sched', (select count(*) from c),
    'done', (select count(*) from c where done),
    'pct', case when (select count(*) from c) = 0 then null
                else round(100.0 * (select count(*) from c where done) / (select count(*) from c)) end);
$$;

create or replace function public._total_done(p_ath uuid, p_today date) returns int
language sql stable security definer set search_path = public, pg_temp as $$
  select count(*)::int from public.assignments a
  where a.athlete_id = p_ath and a.active and a.session_date is not null and a.session_date <= p_today and public._session_done(a.id);
$$;

create or replace function public._ny_today() returns date
language sql stable as $$ select (now() at time zone 'America/New_York')::date; $$;

-- Badges: s5 / s10 / s20 = 5 / 10 / 20 sessions finished; w80 / w100 = at least 80% / 100% of the last 28 days
-- (needs at least 8 scheduled sessions in that window); lvl = a new top level in a drill (see submit_result).
create or replace function public._award_badges(p_ath uuid, p_today date) returns text[]
language plpgsql security definer set search_path = public, pg_temp as $$
declare st jsonb := public._streak(p_ath, p_today); total int := public._total_done(p_ath, p_today);
        want text[] := '{}'; got text[];
begin
  if total >= 5 then want := array_append(want, 's5'); end if;
  if total >= 10 then want := array_append(want, 's10'); end if;
  if total >= 20 then want := array_append(want, 's20'); end if;
  if (st->>'sched')::int >= 8 and (st->>'pct')::numeric >= 80 then want := array_append(want, 'w80'); end if;
  if (st->>'sched')::int >= 8 and (st->>'pct')::numeric >= 100 then want := array_append(want, 'w100'); end if;
  with ins as (
    insert into public.badges_earned(athlete_id, badge_key) select p_ath, k from unnest(want) k
    on conflict do nothing returning badge_key)
  select coalesce(array_agg(badge_key), '{}') into got from ins;
  return got;
end $$;

-- ============ athlete functions ============
-- Scheduled sessions between two dates (at most 100 days).
create or replace function public.my_schedule(p_from date, p_to date) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'title', s.title, 'steps', s.steps, 'note', s.note, 'session_date', s.session_date,
    'done_steps', coalesce((select jsonb_agg(distinct r.step) from public.results r where r.assignment_id = s.id and r.step is not null), '[]'::jsonb),
    'done', public._session_done(s.id)
  ) order by s.session_date, s.created_at), '[]'::jsonb)
  from public.assignments s
  where s.athlete_id = public._my_athlete() and s.active and s.session_date is not null
    and s.session_date between p_from and least(p_to, p_from + 100);
$$;

-- The older, undated assignments (from before the calendar existed) only.
create or replace function public.my_assignments() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'title', s.title, 'steps', s.steps, 'note', s.note,
    'start_date', s.start_date, 'due_date', s.due_date, 'created_at', s.created_at,
    'done_steps', coalesce((select jsonb_agg(distinct r.step) from public.results r where r.assignment_id = s.id and r.step is not null), '[]'::jsonb)
  ) order by s.created_at desc), '[]'::jsonb)
  from public.assignments s
  where s.athlete_id = public._my_athlete() and s.active and s.session_date is null
    and (s.start_date is null or s.start_date <= current_date);
$$;

create or replace function public.my_progress(p_today date default null) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_ath uuid := public._my_athlete(); v_today date := public._ny_today();
begin
  if v_ath is null then return null; end if;
  if p_today is not null and abs(p_today - v_today) <= 2 then v_today := p_today; end if;   -- trust the device's date only if it is close to New York's
  return jsonb_build_object(
    'today', v_today,
    'streak', public._streak(v_ath, v_today),
    'total_done', public._total_done(v_ath, v_today),
    'badges', coalesce((select jsonb_agg(jsonb_build_object('key', b.badge_key, 'earned_at', b.earned_at) order by b.earned_at) from public.badges_earned b where b.athlete_id = v_ath), '[]'::jsonb),
    'rewards', coalesce((select jsonb_object_agg(w.badge_key, w.reward_text) from public.rewards w where coalesce(w.reward_text, '') <> ''), '{}'::jsonb)
  );
end $$;

-- All of the athlete's own results (for the graphs).
create or replace function public.my_results(p_since date default null, p_limit int default 600) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(x order by x.created_at), '[]'::jsonb) from (
    select r.drill, r.payload, r.meta, r.created_at from public.results r
    where r.athlete_id = public._my_athlete() and (p_since is null or r.created_at >= p_since)
    order by r.created_at desc limit least(greatest(p_limit, 1), 1000)
  ) x;
$$;

-- Same rules as before, plus: refuse to link a result to a session more than a day in the future,
-- and award badges after saving. Same function signature as before, so nothing else changes.
create or replace function public.submit_result(
  p_assignment uuid, p_step int, p_drill text, p_payload jsonb, p_meta jsonb, p_client_ts timestamptz
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ath uuid := public._my_athlete(); v_id uuid; v_today int; v_ny date := public._ny_today();
        v_new text[]; v_lvl numeric; v_n int; v_max numeric; v_ins int; v_sd date;
begin
  if v_ath is null then return jsonb_build_object('ok', false, 'reason', 'not_signed_in'); end if;
  if p_drill is null or char_length(p_drill) > 80 or p_payload is null then return jsonb_build_object('ok', false, 'reason', 'bad_data'); end if;
  if pg_column_size(p_payload) > 50000 or (p_meta is not null and pg_column_size(p_meta) > 5000) then
    return jsonb_build_object('ok', false, 'reason', 'too_large');
  end if;
  select count(*) into v_today from public.results where athlete_id = v_ath and created_at > now() - interval '1 day';
  if v_today >= 300 then return jsonb_build_object('ok', false, 'reason', 'limit'); end if;
  if p_assignment is not null then
    select session_date into v_sd from public.assignments where id = p_assignment and athlete_id = v_ath;
    if not found or (v_sd is not null and v_sd > v_ny + 1) then p_assignment := null; p_step := null; end if;
  end if;
  insert into public.results(athlete_id, assignment_id, step, drill, payload, meta, client_ts)
  values (v_ath, p_assignment, p_step, p_drill, p_payload, p_meta, p_client_ts) returning id into v_id;
  update public.device_links set last_seen = now() where uid = auth.uid();

  v_new := public._award_badges(v_ath, v_ny);
  -- "lvl": a new highest level in this drill (needs at least 2 earlier results of the drill, so the first runs do not count)
  if (p_payload->>'level') ~ '^-?[0-9]+(\.[0-9]+)?$' then
    v_lvl := (p_payload->>'level')::numeric;
    select count(*), max(case when (r.payload->>'level') ~ '^-?[0-9]+(\.[0-9]+)?$' then (r.payload->>'level')::numeric end)
      into v_n, v_max from public.results r where r.athlete_id = v_ath and r.drill = p_drill and r.id <> v_id;
    if v_n >= 2 and v_max is not null and v_lvl > v_max then
      insert into public.badges_earned(athlete_id, badge_key) values (v_ath, 'lvl') on conflict do nothing;
      get diagnostics v_ins = row_count;
      if v_ins > 0 then v_new := array_append(v_new, 'lvl'); end if;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'id', v_id, 'new_badges', to_jsonb(v_new), 'streak', public._streak(v_ath, v_ny));
end $$;

-- ============ admin function: streak numbers for every athlete ============
create or replace function public.admin_streaks(p_today date default null) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_today date := coalesce(p_today, public._ny_today());
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('athlete_id', a.id, 'streak', public._streak(a.id, v_today), 'total_done', public._total_done(a.id, v_today)) order by a.name)
                   from public.athletes a), '[]'::jsonb);
end $$;

-- ============ who may call which function ============
revoke all on function public._session_done(uuid), public._streak(uuid, date), public._total_done(uuid, date), public._ny_today(), public._award_badges(uuid, date) from public, anon, authenticated;
revoke all on function public.my_schedule(date, date), public.my_progress(date), public.my_results(date, int), public.admin_streaks(date) from public, anon;
revoke all on function public.my_assignments(), public.submit_result(uuid, int, text, jsonb, jsonb, timestamptz) from public, anon;
grant execute on function public.my_schedule(date, date) to authenticated;
grant execute on function public.my_progress(date) to authenticated;
grant execute on function public.my_results(date, int) to authenticated;
grant execute on function public.admin_streaks(date) to authenticated;
grant execute on function public.my_assignments() to authenticated;
grant execute on function public.submit_result(uuid, int, text, jsonb, jsonb, timestamptz) to authenticated;
