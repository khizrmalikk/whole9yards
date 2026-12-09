-- The Whole 9 Yards: standalone gallery page
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- STEP 1. A table for loose gallery photos (not tied to a project)
-- ---------------------------------------------------------------------------
-- url         the image URL in Vercel Blob
-- caption     optional caption / alt text
-- sort_order  the manual order set by dragging tiles in the manager
-- created_at  when it was uploaded

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  caption text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_gallery_sort_order
  on public.gallery (sort_order, created_at desc);

alter table public.gallery enable row level security;

-- Anyone may read the gallery; only the site's server (service-role key) writes.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'gallery'
      and policyname = 'Public can read gallery'
  ) then
    create policy "Public can read gallery" on public.gallery
      for select using (true);
  end if;
end $$;

-- Tell the API layer about the new table straight away.
notify pgrst, 'reload schema';
