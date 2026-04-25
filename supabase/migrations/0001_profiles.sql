-- LegacyApp: profile rows for authenticated users.
--
-- Run this in the Supabase SQL Editor (or `supabase db push` if using the CLI).
--
-- Auth.users is created/managed by Supabase Auth. We mirror per-user data into
-- a public.profiles table so we can read/write it from the client under RLS.

create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  name          text not null,
  avatar        text,
  bio           text,
  date_of_birth date,
  is_premium    boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Keep updated_at honest.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- RLS: every row is owned by exactly one auth user. Reads/writes are gated by
-- auth.uid() = id so a signed-in client can only ever touch its own row.
alter table public.profiles enable row level security;

drop policy if exists "profiles owner select" on public.profiles;
create policy "profiles owner select"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles owner insert" on public.profiles;
create policy "profiles owner insert"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles owner update" on public.profiles;
create policy "profiles owner update"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles owner delete" on public.profiles;
create policy "profiles owner delete"
  on public.profiles for delete
  using (auth.uid() = id);

-- Auto-provision a profile row when a new auth user is created. This handles
-- the email-confirmation flow (where the client cannot insert before the user
-- has a session) and keeps profiles 1:1 with auth.users.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
