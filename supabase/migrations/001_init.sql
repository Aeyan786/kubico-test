-- Kubico: initial schema (profiles, clients, projects) with Row Level Security.
-- Run once in the Supabase SQL editor (or with the Supabase CLI).

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per login account (admin, staff, client).
-- Holds the role and active flag checked on every request, plus the
-- personal details of admin/staff. Client contact details live in clients.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        text not null check (role in ('admin', 'staff', 'client')),
  full_name   text,
  email       text,
  phone       text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint profiles_team_details_check
    check (role = 'client' or (full_name is not null and email is not null))
);

create index profiles_role_idx on public.profiles (role);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- clients: the client record projects belong to. user_id links the client's
-- My Kubico login. Email is unique (case-insensitive) to prevent duplicates.
-- ---------------------------------------------------------------------------
create table public.clients (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid unique references public.profiles (id) on delete set null,
  full_name   text not null,
  email       text not null,
  phone       text not null,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index clients_email_unique_idx on public.clients (lower(email));

create trigger clients_set_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- projects: each project belongs to one client; a client can have many.
-- A client cannot be deleted while it still has projects.
-- ---------------------------------------------------------------------------
create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null references public.clients (id) on delete restrict,
  name        text not null,
  location    text not null,
  start_date  date not null,
  end_date    date not null,
  status      text not null default 'upcoming'
              check (status in ('upcoming', 'in_progress', 'on_hold', 'completed')),
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint projects_dates_check check (end_date >= start_date)
);

create index projects_client_id_idx on public.projects (client_id);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- The backend's service-role key bypasses RLS for admin/staff operations.
-- These policies cover any request made with a user's own token (the
-- My Kubico endpoints use one): users read only their own data, and nobody
-- can write directly. There are no policies for the anon role.
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.clients  enable row level security;
alter table public.projects enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "Clients can read their own client record"
  on public.clients for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Clients can read their own projects"
  on public.projects for select
  to authenticated
  using (
    client_id in (
      select c.id from public.clients c where c.user_id = (select auth.uid())
    )
  );
