-- BPNY Online: update 4 (round-by-round data). Run in Supabase > SQL Editor. Safe to run twice.
-- Needs 1-schema.sql and 3-schedule-streaks.sql to have been run first.
-- Each finished drill can now save its individual rounds / trials. They are kept in their own column so the normal
-- results lists stay small, and are fetched only when you download the round-by-round file.
alter table public.results add column if not exists trials jsonb;

-- Same function signature as before (nothing else changes). The only difference: the "trials" list is stored separately.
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
  insert into public.results(athlete_id, assignment_id, step, drill, payload, meta, client_ts, trials)
  values (v_ath, p_assignment, p_step, p_drill, p_payload - 'trials', p_meta, p_client_ts,
          case when jsonb_typeof(p_payload->'trials') = 'array' then p_payload->'trials' end) returning id into v_id;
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

revoke all on function public.submit_result(uuid, int, text, jsonb, jsonb, timestamptz) from public, anon;
grant execute on function public.submit_result(uuid, int, text, jsonb, jsonb, timestamptz) to authenticated;
