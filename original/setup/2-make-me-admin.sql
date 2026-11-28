-- Run AFTER you have created your own admin login (Supabase > Authentication > Users > Add user).
-- Replace the email below with that login's email, then Run.
insert into public.admins(uid)
select id from auth.users where email = 'PUT-YOUR-ADMIN-EMAIL-HERE'
on conflict do nothing;

-- Check: this should return one row with your email.
select u.email, a.uid from public.admins a join auth.users u on u.id = a.uid;
