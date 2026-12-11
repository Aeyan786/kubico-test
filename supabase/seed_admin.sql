-- Registers the existing Supabase Auth admin account as a Kubico admin.
-- Run once after 001_init.sql. Replace the email and name before running.

insert into public.profiles (id, role, full_name, email)
select id, 'admin', 'Kubico Admin', email
from auth.users
where email = 'admin@example.com'
on conflict (id) do update set role = 'admin', is_active = true;
