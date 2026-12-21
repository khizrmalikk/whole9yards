-- The Whole 9 Yards: quotations for the portfolio manager
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Run supabase-invoices.sql first: this file builds on its tables.
-- Safe to run more than once.
--
-- Private business records, like clients and invoices. Row level security is
-- on and there are NO policies, so the public (anon) key can read and write
-- nothing. Only the site's server, using SUPABASE_SERVICE_ROLE_KEY, can.

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  -- The running count of quotations. 102 existed before this system.
  -- This count is separate from the invoice count.
  count integer not null,
  -- The number as printed, e.g. 103
  number text not null,
  status text not null default 'draft' check (status in ('draft', 'issued')),

  -- Which saved client it was written for. Kept if the client is later deleted.
  client_id uuid references public.clients (id) on delete set null,
  -- A copy of the client's details as they were on the quotation, so an old
  -- quotation never changes when the client record is edited.
  client_name text not null default '',
  client_address text not null default '',

  quote_date date,

  -- [{ "description": "1 Bed Apartment premium finish\nWAVES Apt 907", "qty": 1, "price": 22000 }]
  items jsonb not null default '[]'::jsonb,
  vat boolean not null default true,
  -- One term per line.
  terms text not null default E'All rates quoted are valid for 15 days\n50% advance and 50% on completion',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists quotations_number_unique on public.quotations (upper(number));
create unique index if not exists quotations_count_unique on public.quotations (count);
create index if not exists quotations_created_at on public.quotations (created_at desc);

alter table public.quotations enable row level security;

-- An invoice remembers the quotation it was created from, if any.
-- Kept (as null) if the quotation is later deleted.
alter table public.invoices
  add column if not exists quotation_id uuid references public.quotations (id) on delete set null;

create index if not exists invoices_quotation_id on public.invoices (quotation_id);

-- Tell the API layer about the new table and column straight away.
notify pgrst, 'reload schema';
