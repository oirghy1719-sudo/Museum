-- Run this SQL in your Supabase SQL Editor to set up the Couple Museum database & storage bucket.

-- 1. Settings table (key-value store for couple_names and intro)
create table if not exists public.settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.settings (key, value)
values
  ('couple_names', 'Theo & Luna'),
  ('intro', 'A quiet archive of every rainy walk, sunlit morning, and shared milestone we never want to forget.')
on conflict (key) do nothing;

-- 2. Memories table
create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text not null default '',
  date date not null,
  image_path text not null,
  created_at timestamptz not null default now()
);

create index if not exists memories_date_idx on public.memories (date asc);

-- 3. Enable Row Level Security
alter table public.settings enable row level security;
alter table public.memories enable row level security;

-- Public read policies (no login required for visitors)
create policy "Public can read settings"
  on public.settings for select
  to anon, authenticated
  using (true);

create policy "Public can read memories"
  on public.memories for select
  to anon, authenticated
  using (true);

-- Authenticated admin write policies
create policy "Authenticated users can upsert settings"
  on public.settings for all
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can insert memories"
  on public.memories for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update memories"
  on public.memories for update
  to authenticated
  using (true)
  with check (true);

create policy "Authenticated users can delete memories"
  on public.memories for delete
  to authenticated
  using (true);

-- 4. Public Storage Bucket "photos"
insert into storage.buckets (id, name, public)
values ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "Public can view photos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'photos');

create policy "Authenticated users can upload photos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'photos');

create policy "Authenticated users can update photos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'photos');

create policy "Authenticated users can delete photos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'photos');
