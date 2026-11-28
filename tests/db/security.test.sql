-- Security and behaviour tests for the BPNY database, run by tests/db/run.sh on a throw-away local PostgreSQL.
-- Every check either passes silently or stops the run with "FAIL: ...".
\set ON_ERROR_STOP on
\set QUIET on
\o /dev/null
set client_min_messages = warning;

create function pg_temp.check(ok boolean, msg text) returns void language plpgsql as $$
begin if ok is not true then raise exception '%', msg; end if; end $$;

-- ---------- people ----------
\set admin_uid  '00000000-0000-0000-0000-00000000000a'
\set dev1       '00000000-0000-0000-0000-000000000001'
\set dev2       '00000000-0000-0000-0000-000000000002'
\set stranger   '00000000-0000-0000-0000-000000000003'
\set guesser    '00000000-0000-0000-0000-000000000004'
insert into auth.users(id, email) values (:'admin_uid', 'coach@example.com');
-- make-me-admin.sql, with the placeholder filled in
insert into public.admins(uid) select id from auth.users where email = 'coach@example.com' on conflict do nothing;

select set_config('t.today', ((now() at time zone 'America/New_York')::date)::text, false) as _ \gset

-- ---------- admin: create athletes ----------
set role authenticated;
select set_config('request.jwt.claim.sub', :'admin_uid', false) as _ \gset
select (r->>'code') as code1, (r->>'id') as ath1 from (select public.admin_create_athlete('Alex', 'U12', 'Pat', true, null, null) r) x \gset
select (r->>'code') as code2, (r->>'id') as ath2 from (select public.admin_create_athlete('Blake', 'U12', null, true, null, null) r) x \gset
select (r->>'code') as code_nc, (r->>'id') as ath_nc from (select public.admin_create_athlete('Casey', null, null, false, null, null) r) x \gset
select pg_temp.check(public.is_admin(), 'FAIL: admin is not recognised as admin');
do $$ begin
  if (select count(*) from public.athletes) <> 3 then raise exception 'FAIL: admin should see 3 athletes'; end if;
  if exists (select 1 from public.athletes where code_hash is null) then raise exception 'FAIL: code hash missing'; end if;
end $$;
select pg_temp.check(:'code1' ~ '^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$', 'FAIL: code format');
-- a dated session for athlete 1 today (2 drills) and one far in the future
insert into public.assignments(athlete_id, title, steps, session_date)
values (:'ath1', 'Today', '[{"drill":"saccade-trainer"},{"drill":"stop-and-go"}]', current_setting('t.today')::date) returning id as sess_today \gset
insert into public.assignments(athlete_id, title, steps, session_date)
values (:'ath1', 'Later', '[{"drill":"saccade-trainer"}]', current_setting('t.today')::date + 10) returning id as sess_future \gset
insert into public.assignments(athlete_id, title, steps, session_date)
values (:'ath2', 'Blake today', '[{"drill":"saccade-trainer"}]', current_setting('t.today')::date) returning id as sess_b \gset

-- ---------- not signed in (anon role) can call nothing ----------
reset role; set role anon;
select set_config('request.jwt.claim.sub', '', false) as _ \gset
do $$ begin perform public.my_profile(); raise exception 'FAIL: anon called my_profile'; exception when insufficient_privilege then null; end $$;
do $$ begin perform public.redeem_code('x'); raise exception 'FAIL: anon called redeem_code'; exception when insufficient_privilege then null; end $$;
do $$ begin perform 1 from public.athletes; raise exception 'FAIL: anon read athletes'; exception when insufficient_privilege then null; end $$;

-- ---------- a signed-in stranger (anonymous sign-in, no code yet) ----------
reset role; set role authenticated;
select set_config('request.jwt.claim.sub', :'stranger', false) as _ \gset
do $$ begin
  if public.is_admin() then raise exception 'FAIL: stranger is admin'; end if;
  if public.my_profile() <> 'null'::jsonb then raise exception 'FAIL: stranger has a profile'; end if;
  if public.my_progress(null) is not null then raise exception 'FAIL: stranger has progress'; end if;
  if (select count(*) from public.athletes) <> 0 then raise exception 'FAIL: stranger sees athletes'; end if;
  if (select count(*) from public.results) <> 0 then raise exception 'FAIL: stranger sees results'; end if;
  if (select count(*) from public.assignments) <> 0 then raise exception 'FAIL: stranger sees assignments'; end if;
  if (select count(*) from public.workouts) <> 0 then raise exception 'FAIL: stranger sees workouts'; end if;
  if (select count(*) from public.device_links) <> 0 then raise exception 'FAIL: stranger sees device links'; end if;
end $$;
do $$ begin perform 1 from public.redeem_attempts; raise exception 'FAIL: redeem_attempts readable'; exception when insufficient_privilege then null; end $$;
do $$ begin perform public.admin_create_athlete('x', null, null, true, null, null); raise exception 'FAIL: stranger created athlete'; exception when insufficient_privilege then null; end $$;
do $$ begin perform public.admin_streaks(null); raise exception 'FAIL: stranger read streaks'; exception when insufficient_privilege then null; end $$;
do $$ begin perform public._make_code(); raise exception 'FAIL: helper callable'; exception when insufficient_privilege then null; end $$;
do $$ begin perform public._streak(gen_random_uuid(), current_date); raise exception 'FAIL: helper callable'; exception when insufficient_privilege then null; end $$;
do $$ begin insert into public.admins(uid) values (auth.uid()); raise exception 'FAIL: stranger made self admin'; exception when insufficient_privilege then null; end $$;
do $$ begin
  update public.athletes set consent_given = true;      -- silently matches no rows under row level security
  if found then raise exception 'FAIL: stranger updated athletes'; end if;
end $$;
do $$ begin
  insert into public.results(athlete_id, drill, payload) select id, 'x', '{}' from public.athletes;
  if found then raise exception 'FAIL: stranger inserted a result'; end if;
end $$;
do $$ begin
  if (public.submit_result(null, null, 'saccade-trainer', '{}', null, null))->>'reason' <> 'not_signed_in' then raise exception 'FAIL: unlinked submit'; end if;
end $$;

-- ---------- codes ----------
select set_config('request.jwt.claim.sub', :'dev1', false) as _ \gset
select (public.redeem_code('AAAA-AAAA-AAAA'))->>'reason' as r \gset
select pg_temp.check(:'r' = 'invalid', 'FAIL: wrong code accepted:');
select (public.redeem_code(:'code_nc'))->>'reason' as r \gset
select pg_temp.check(:'r' = 'no_consent', 'FAIL: athlete without consent:');
-- lower case and no dashes still work
select (public.redeem_code(lower(replace(:'code1', '-', ''))))->>'ok' as r \gset
select pg_temp.check(:'r' = 'true', 'FAIL: right code refused');
do $$ begin
  if public.my_profile()->>'name' <> 'Alex' then raise exception 'FAIL: profile after code'; end if;
  if (select count(*) from public.athletes) <> 0 then raise exception 'FAIL: linked athlete reads athletes table'; end if;
  if jsonb_array_length(public.my_schedule(current_setting('t.today')::date - 1, current_setting('t.today')::date + 30)) <> 2 then raise exception 'FAIL: own schedule'; end if;
end $$;

-- ---------- results ----------
select public.submit_result(:'sess_today', 0, 'saccade-trainer', '{"level":3,"accuracy":80,"trials":[{"trial_no":1},{"trial_no":2}]}', '{"hz":60}', now()) as s1 \gset
select public.submit_result(:'sess_b', 0, 'saccade-trainer', '{"level":3}', null, null) as s_other \gset
select public.submit_result(:'sess_future', 0, 'saccade-trainer', '{"level":3}', null, null) as s_future \gset
select public.submit_result(:'sess_today', 1, 'stop-and-go', '{"level":2}', null, null) as s2 \gset
select public.submit_result(null, null, repeat('x', 81), '{}', null, null) as s_bad \gset
select public.submit_result(null, null, 'x', jsonb_build_object('big', repeat('y', 60000)), null, null) as s_big \gset
reset role;
select set_config('t.s1', :'s1', false), set_config('t.so', :'s_other', false), set_config('t.sf', :'s_future', false),
       set_config('t.s2', :'s2', false), set_config('t.sbad', :'s_bad', false), set_config('t.sbig', :'s_big', false),
       set_config('t.ath1', :'ath1', false) \gset
do $$
declare s1 jsonb := current_setting('t.s1')::jsonb; so jsonb := current_setting('t.so')::jsonb; sf jsonb := current_setting('t.sf')::jsonb; s2 jsonb := current_setting('t.s2')::jsonb;
begin
  if (s1->>'ok')::boolean is not true then raise exception 'FAIL: submit %', s1; end if;
  if (select trials from public.results where id = (s1->>'id')::uuid) <> '[{"trial_no":1},{"trial_no":2}]'::jsonb then raise exception 'FAIL: trials not stored separately'; end if;
  if (select payload ? 'trials' from public.results where id = (s1->>'id')::uuid) then raise exception 'FAIL: trials left in payload'; end if;
  if (select assignment_id from public.results where id = (so->>'id')::uuid) is not null then raise exception 'FAIL: result linked to another athlete''s session'; end if;
  if (select athlete_id from public.results where id = (so->>'id')::uuid) <> current_setting('t.ath1')::uuid then raise exception 'FAIL: result saved for wrong athlete'; end if;
  if (select assignment_id from public.results where id = (sf->>'id')::uuid) is not null then raise exception 'FAIL: result linked to a future session'; end if;
  if (s2->'streak'->>'pct') <> '100' then raise exception 'FAIL: streak after finishing today: %', s2->'streak'; end if;
  if (current_setting('t.sbad')::jsonb)->>'reason' <> 'bad_data' then raise exception 'FAIL: long drill id accepted'; end if;
  if (current_setting('t.sbig')::jsonb)->>'reason' <> 'too_large' then raise exception 'FAIL: oversized payload accepted'; end if;
end $$;

-- ---------- a second device with athlete 2's code sees only athlete 2 ----------
set role authenticated;
select set_config('request.jwt.claim.sub', :'dev2', false) as _ \gset
select (public.redeem_code(:'code2'))->>'ok' as r \gset
do $$ begin
  if public.my_profile()->>'name' <> 'Blake' then raise exception 'FAIL: second athlete profile'; end if;
  if jsonb_array_length(public.my_results(null, 600)) <> 0 then raise exception 'FAIL: athlete 2 sees athlete 1''s results'; end if;
  if jsonb_array_length(public.my_schedule(current_setting('t.today')::date - 1, current_setting('t.today')::date + 30)) <> 1 then raise exception 'FAIL: athlete 2 schedule'; end if;
end $$;

-- ---------- new code signs out old devices ----------
select set_config('request.jwt.claim.sub', :'admin_uid', false) as _ \gset
select (public.admin_reset_code(:'ath1'))->>'code' as code1b \gset
select (public.admin_streaks(null)) is not null as ok \gset
select set_config('request.jwt.claim.sub', :'dev1', false) as _ \gset
do $$ begin
  if public.my_profile() <> 'null'::jsonb then raise exception 'FAIL: old device still signed in after new code'; end if;
end $$;
select (public.redeem_code(:'code1'))->>'reason' as r \gset
select pg_temp.check(:'r' = 'invalid', 'FAIL: old code still works:');
select (public.redeem_code(:'code1b'))->>'ok' as r \gset
select pg_temp.check(:'r' = 'true', 'FAIL: new code refused');

-- ---------- guessing is limited per browser ----------
select set_config('request.jwt.claim.sub', :'guesser', false) as _ \gset
do $$ begin for i in 1..8 loop perform public.redeem_code('ZZZZ-ZZZZ-ZZZZ'); end loop; end $$;
select coalesce((public.redeem_code(:'code2'))->>'reason', 'accepted') as r \gset
select pg_temp.check(:'r' = 'too_many_tries', 'FAIL: no lockout after 8 wrong codes:');

-- ---------- with real data in every table, a stranger and a linked athlete still read nothing directly ----------
select set_config('request.jwt.claim.sub', :'admin_uid', false) as _ \gset
insert into public.workouts(name, steps) values ('W', '[{"drill":"saccade-trainer"}]');
insert into public.rewards(badge_key, reward_text) values ('s5', 'Sticker');
reset role;
insert into public.badges_earned(athlete_id, badge_key) values (current_setting('t.ath1')::uuid, 's5');
set role authenticated;
do $$
declare who text;
begin
  foreach who in array array['00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002'] loop
    perform set_config('request.jwt.claim.sub', who, true);
    if (select count(*) from public.athletes) + (select count(*) from public.results) + (select count(*) from public.assignments)
       + (select count(*) from public.workouts) + (select count(*) from public.rewards) + (select count(*) from public.badges_earned)
       + (select count(*) from public.device_links) + (select count(*) from public.admins) <> 0
    then raise exception 'FAIL: % can read table rows directly', who; end if;
  end loop;
end $$;

-- ---------- deleting an athlete removes their data ----------
select set_config('request.jwt.claim.sub', :'admin_uid', false) as _ \gset
delete from public.athletes where id = :'ath1';
reset role;
do $$ begin
  if exists (select 1 from public.results where athlete_id = current_setting('t.ath1')::uuid) then raise exception 'FAIL: results left after delete'; end if;
  if exists (select 1 from public.assignments where athlete_id = current_setting('t.ath1')::uuid) then raise exception 'FAIL: sessions left after delete'; end if;
end $$;

\echo 'all database tests passed'
