-- Minimal stand-in for the parts of Supabase the migrations rely on, so they can be tested on plain PostgreSQL.
-- It is NOT Supabase: it only fakes the roles, the auth schema and auth.uid(), and copies Supabase's habit of granting
-- new tables and functions in "public" to the API roles (the migrations must revoke what they do not want exposed).
create role anon nologin;
create role authenticated nologin;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;

create schema auth;
grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key, email text unique);
-- Supabase reads the signed-in user from the request's JWT; the tests set it with set_config('request.jwt.claim.sub', ...)
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant execute on function auth.uid() to anon, authenticated;
