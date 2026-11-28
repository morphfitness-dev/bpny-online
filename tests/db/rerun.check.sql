-- After re-running ONE migration on its own, the admin must still reach every table (run by run.sh).
\set ON_ERROR_STOP on
\o /dev/null
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
select count(*) from public.athletes;
select count(*) from public.assignments;
select count(*) from public.results;
select count(*) from public.device_links;
select count(*) from public.workouts;
select count(*) from public.rewards;
select count(*) from public.badges_earned;
select public.admin_streaks(null);
