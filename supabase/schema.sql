-- Run this once in the Supabase SQL Editor.
-- A profile is created automatically when a new Auth user signs up.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  branch text,
  target_role text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Users can read only their own profile.
create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- Users can edit their profile details, but cannot change ownership or created_at.
revoke update on public.profiles from authenticated;
grant update (full_name, branch, target_role) on public.profiles to authenticated;

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Interview practice sessions. Users can read and add only their own sessions.
create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null,
  answers jsonb not null,
  created_at timestamp not null default now()
);

alter table public.interview_sessions enable row level security;

create policy "Users can read their own interview sessions"
  on public.interview_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own interview sessions"
  on public.interview_sessions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

grant select, insert on public.interview_sessions to authenticated;

-- Career Copilot activity log for resume checks, skill gaps, and roadmap tasks.
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,
  type text,
  data jsonb,
  created_at timestamptz default now()
);

alter table public.activities enable row level security;

create policy "Users can read their own activities"
  on public.activities for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own activities"
  on public.activities for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

grant select, insert on public.activities to authenticated;
