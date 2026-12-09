-- The Whole 9 Yards: database changes for the 2026 redesign
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to run more than once.

-- ---------------------------------------------------------------------------
-- STEP 1. New fields for the portfolio manager
-- ---------------------------------------------------------------------------
-- status      draft projects are hidden from the public site
-- featured    starred projects appear on the home page
-- sort_order  the manual order set by dragging rows in the manager
-- year        completion year shown on the project page

alter table public.projects
  add column if not exists status text not null default 'published',
  add column if not exists featured boolean not null default false,
  add column if not exists sort_order integer not null default 0,
  add column if not exists year text not null default '';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'projects_status_check'
  ) then
    alter table public.projects
      add constraint projects_status_check check (status in ('draft', 'published'));
  end if;
end $$;

create index if not exists idx_projects_sort_order
  on public.projects (sort_order, created_at desc);

-- Tell the API layer about the new columns straight away.
notify pgrst, 'reload schema';


-- ---------------------------------------------------------------------------
-- STEP 2 (recommended). Lock the table down
-- ---------------------------------------------------------------------------
-- Run this ONLY after adding SUPABASE_SERVICE_ROLE_KEY to the site's
-- environment variables (Vercel and .env.local). The site then reads and
-- writes through its own server with that key, and the public key can do
-- nothing except read published projects.
--
-- To use it, remove the /* and */ lines and run this block.

/*
drop policy if exists "Allow public read access" on public.projects;
drop policy if exists "Allow authenticated users to manage projects" on public.projects;

create policy "Public can read published projects" on public.projects
  for select using (status = 'published');
*/
