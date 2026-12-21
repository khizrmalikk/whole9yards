-- The Whole 9 Yards: clients and invoices for the portfolio manager
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Safe to run more than once.
--
-- These two tables hold private business records. Row level security is on
-- and there are NO policies, so the public (anon) key can read and write
-- nothing. Only the site's server, using SUPABASE_SERVICE_ROLE_KEY, can.

-- ---------------------------------------------------------------------------
-- Clients: saved once, then picked when writing an invoice
-- ---------------------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  -- Short code that sits in the middle of invoice numbers: TW9Y-STAY-118
  code text not null,
  address text not null default '',
  trn text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists clients_code_unique on public.clients (upper(code));

alter table public.clients enable row level security;

-- ---------------------------------------------------------------------------
-- Invoices
-- ---------------------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  -- The running count across ALL clients. 117 existed before this system.
  count integer not null,
  -- The full number as printed, e.g. TW9Y-STAY-118
  number text not null,
  status text not null default 'draft' check (status in ('draft', 'issued')),

  -- Which saved client it was written for. Kept if the client is later deleted.
  client_id uuid references public.clients (id) on delete set null,
  -- A copy of the client's details as they were on the invoice, so an old
  -- invoice never changes when the client record is edited.
  client_name text not null default '',
  client_address text not null default '',
  client_trn text not null default '',

  project text not null default '',
  subject text not null default '',
  po_number text not null default '',
  issue_date date,
  due_date date,

  -- [{ "service": "", "description": "", "floor": "", "percent": 100, "amount": 24000 }]
  lines jsonb not null default '[]'::jsonb,
  vat boolean not null default true,
  stage text not null default 'advance' check (stage in ('advance', 'final')),
  advance_percent numeric(5, 2) not null default 50,
  terms text not null default 'Payment to be received within 14 days',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists invoices_number_unique on public.invoices (upper(number));
create unique index if not exists invoices_count_unique on public.invoices (count);
create index if not exists invoices_created_at on public.invoices (created_at desc);

alter table public.invoices enable row level security;

-- Tell the API layer about the new tables straight away.
notify pgrst, 'reload schema';
