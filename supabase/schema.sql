create extension if not exists "pgcrypto";

create table if not exists public.wardrobe_owners (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  display_name text not null default 'Privater Kleiderschrank'
);

insert into public.wardrobe_owners (id, display_name)
values ('00000000-0000-0000-0000-000000000001', 'Privater MVP-Kleiderschrank')
on conflict (id) do nothing;

create table if not exists public.clothing_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default '00000000-0000-0000-0000-000000000001' references public.wardrobe_owners(id) on delete cascade,
  created_at timestamptz not null default now(),
  name text not null,
  category text not null,
  color text not null,
  season text not null,
  occasion text not null,
  notes text,
  availability text not null default 'verfuegbar',
  image_url text
);

create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default '00000000-0000-0000-0000-000000000001' references public.wardrobe_owners(id) on delete cascade,
  created_at timestamptz not null default now(),
  title text not null,
  prompt text not null,
  reasoning text not null,
  occasion text not null,
  season text not null,
  confidence numeric not null default 0,
  item_ids uuid[] not null default '{}',
  is_favorite boolean not null default false
);

alter table public.clothing_items
  add column if not exists owner_id uuid not null default '00000000-0000-0000-0000-000000000001' references public.wardrobe_owners(id) on delete cascade;

alter table public.outfits
  add column if not exists owner_id uuid not null default '00000000-0000-0000-0000-000000000001' references public.wardrobe_owners(id) on delete cascade;

create index if not exists clothing_items_owner_created_idx
on public.clothing_items (owner_id, created_at desc);

create index if not exists outfits_owner_favorite_created_idx
on public.outfits (owner_id, is_favorite, created_at desc);

insert into storage.buckets (id, name, public)
values ('clothing-photos', 'clothing-photos', true)
on conflict (id) do update set public = excluded.public;

alter table public.clothing_items enable row level security;
alter table public.outfits enable row level security;
alter table public.wardrobe_owners enable row level security;

drop policy if exists "Allow anon read MVP wardrobe owner" on public.wardrobe_owners;
drop policy if exists "Allow anon read clothing items" on public.clothing_items;
drop policy if exists "Allow anon insert clothing items" on public.clothing_items;
drop policy if exists "Allow anon read outfits" on public.outfits;
drop policy if exists "Allow anon insert outfits" on public.outfits;

create policy "Allow anon read MVP wardrobe owner"
on public.wardrobe_owners for select
to anon
using (id = '00000000-0000-0000-0000-000000000001');

create policy "Allow anon read clothing items"
on public.clothing_items for select
to anon
using (owner_id = '00000000-0000-0000-0000-000000000001');

create policy "Allow anon insert clothing items"
on public.clothing_items for insert
to anon
with check (owner_id = '00000000-0000-0000-0000-000000000001');

create policy "Allow anon read outfits"
on public.outfits for select
to anon
using (owner_id = '00000000-0000-0000-0000-000000000001');

create policy "Allow anon insert outfits"
on public.outfits for insert
to anon
with check (owner_id = '00000000-0000-0000-0000-000000000001');

drop policy if exists "Allow anon upload clothing photos" on storage.objects;
drop policy if exists "Allow anon read clothing photos" on storage.objects;

create policy "Allow anon upload clothing photos"
on storage.objects for insert
to anon
with check (
  bucket_id = 'clothing-photos'
  and (storage.foldername(name))[1] = '00000000-0000-0000-0000-000000000001'
);

create policy "Allow anon read clothing photos"
on storage.objects for select
to anon
using (
  bucket_id = 'clothing-photos'
  and (storage.foldername(name))[1] = '00000000-0000-0000-0000-000000000001'
);

-- Später mit Supabase Auth:
-- 1. Beim Login pro Person einen wardrobe_owners-Datensatz mit auth_user_id = auth.uid() erstellen.
-- 2. Die anon Policies entfernen.
-- 3. Authenticated Policies aktivieren, die owner_id über wardrobe_owners.auth_user_id prüfen.
--
-- Beispiel:
-- create policy "Users read own clothing items"
-- on public.clothing_items for select
-- to authenticated
-- using (
--   exists (
--     select 1 from public.wardrobe_owners
--     where wardrobe_owners.id = clothing_items.owner_id
--       and wardrobe_owners.auth_user_id = auth.uid()
--   )
-- );
