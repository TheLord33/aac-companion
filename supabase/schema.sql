-- AAC Companion: Supabase schema, run in the SQL editor of your Supabase project.
-- Data model mirrors the local SQLite schema (src/db/schema.ts) so sync is a
-- straightforward row-for-row pull/push keyed by client-generated UUIDs.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our Family',
  invite_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  family_id uuid references public.families (id) on delete set null,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key,
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null,
  color_key text not null default 'core',
  sort_order integer not null default 0,
  updated_at bigint not null,
  deleted boolean not null default false
);

create table if not exists public.symbols (
  id uuid primary key,
  family_id uuid not null references public.families (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  label text not null,
  emoji text,
  image_uri text,
  color_key text not null default 'core',
  sort_order integer not null default 0,
  updated_at bigint not null,
  deleted boolean not null default false
);

create index if not exists idx_categories_family on public.categories (family_id);
create index if not exists idx_symbols_family on public.symbols (family_id);
create index if not exists idx_symbols_category on public.symbols (category_id);

-- ---------------------------------------------------------------------------
-- Helper: the caller's family id (or null if not yet in a family)
-- ---------------------------------------------------------------------------

create or replace function public.current_family_id()
returns uuid
language sql
stable
as $$
  select family_id from public.profiles where id = auth.uid()
$$;

-- ---------------------------------------------------------------------------
-- Family creation / joining (bypasses RLS deliberately, via SECURITY DEFINER,
-- so regular clients never get direct INSERT/UPDATE rights on profiles.family_id
-- or families -- that would let anyone join any family without an invite code)
-- ---------------------------------------------------------------------------

create or replace function public.generate_invite_code()
returns text
language sql
as $$
  select upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6))
$$;

create or replace function public.create_family(family_name text)
returns public.families
language plpgsql
security definer
set search_path = public
as $$
declare
  new_family public.families;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  insert into public.families (name, invite_code)
  values (coalesce(nullif(trim(family_name), ''), 'Our Family'), public.generate_invite_code())
  returning * into new_family;

  insert into public.profiles (id, family_id)
  values (auth.uid(), new_family.id)
  on conflict (id) do update set family_id = excluded.family_id;

  return new_family;
end;
$$;

create or replace function public.join_family(code text)
returns public.families
language plpgsql
security definer
set search_path = public
as $$
declare
  target_family public.families;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select * into target_family from public.families where invite_code = upper(trim(code));

  if target_family.id is null then
    raise exception 'Invite code not found';
  end if;

  insert into public.profiles (id, family_id)
  values (auth.uid(), target_family.id)
  on conflict (id) do update set family_id = excluded.family_id;

  return target_family;
end;
$$;

grant execute on function public.create_family(text) to authenticated;
grant execute on function public.join_family(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.families enable row level security;
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.symbols enable row level security;

-- profiles: users may only ever read their own row. All writes go through the
-- SECURITY DEFINER functions above, so there is deliberately no INSERT/UPDATE
-- policy here for the authenticated role.
create policy "profiles: read own row" on public.profiles
  for select using (id = auth.uid());

-- families: only members of a family can see it (needed to display the invite code)
create policy "families: read own family" on public.families
  for select using (id = public.current_family_id());

-- categories: full CRUD scoped to the caller's family
create policy "categories: family read" on public.categories
  for select using (family_id = public.current_family_id());
create policy "categories: family insert" on public.categories
  for insert with check (family_id = public.current_family_id());
create policy "categories: family update" on public.categories
  for update using (family_id = public.current_family_id())
  with check (family_id = public.current_family_id());
create policy "categories: family delete" on public.categories
  for delete using (family_id = public.current_family_id());

-- symbols: full CRUD scoped to the caller's family
create policy "symbols: family read" on public.symbols
  for select using (family_id = public.current_family_id());
create policy "symbols: family insert" on public.symbols
  for insert with check (family_id = public.current_family_id());
create policy "symbols: family update" on public.symbols
  for update using (family_id = public.current_family_id())
  with check (family_id = public.current_family_id());
create policy "symbols: family delete" on public.symbols
  for delete using (family_id = public.current_family_id());

-- ---------------------------------------------------------------------------
-- Storage: custom symbol photos, one folder per family: {family_id}/{filename}
--
-- The bucket is public so getPublicUrl() returns a stable URL we can sync as
-- plain text alongside the other symbol fields, with no expiring signed-URL
-- refresh logic. Reads are effectively gated by the URL being unguessable
-- (random family_id + symbol_id UUIDs), not by auth - acceptable for family
-- photos shared this way, but do not repurpose this bucket for anything more
-- sensitive without switching to private + signed URLs.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('symbol-images', 'symbol-images', true)
on conflict (id) do update set public = true;

create policy "symbol-images: family write" on storage.objects
  for insert with check (
    bucket_id = 'symbol-images'
    and (storage.foldername(name))[1] = public.current_family_id()::text
  );

create policy "symbol-images: family update" on storage.objects
  for update using (
    bucket_id = 'symbol-images'
    and (storage.foldername(name))[1] = public.current_family_id()::text
  );

create policy "symbol-images: family delete" on storage.objects
  for delete using (
    bucket_id = 'symbol-images'
    and (storage.foldername(name))[1] = public.current_family_id()::text
  );
