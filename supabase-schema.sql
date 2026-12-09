-- The Whole 9 Yards: full schema for a NEW Supabase project.
-- If the projects table already exists, run supabase-migration-2026.sql instead.

create table if not exists public.projects (
    id uuid default gen_random_uuid() primary key,
    title varchar(255) not null,
    description text not null,
    category varchar(50) not null check (category in ('Residential', 'Commercial', 'Holiday Homes')),
    type varchar(100) not null default '',
    size varchar(100) not null default '',
    location varchar(255) not null default '',
    thumbnail text not null default '',
    pictures text[] default '{}',
    year text not null default '',
    status text not null default 'published' check (status in ('draft', 'published')),
    featured boolean not null default false,
    sort_order integer not null default 0,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

create index if not exists idx_projects_category on public.projects (category);
create index if not exists idx_projects_sort_order on public.projects (sort_order, created_at desc);

-- Row level security: the public key can only read published projects.
-- The site writes through its server with SUPABASE_SERVICE_ROLE_KEY,
-- which bypasses these policies.
alter table public.projects enable row level security;

drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects" on public.projects
    for select using (status = 'published');

-- Keep updated_at current.
create or replace function public.handle_updated_at()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

drop trigger if exists set_updated_at on public.projects;
create trigger set_updated_at
    before update on public.projects
    for each row
    execute function public.handle_updated_at();
