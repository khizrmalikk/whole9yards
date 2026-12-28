-- The Whole 9 Yards: certificates of completion for the portfolio manager
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Run supabase-invoices.sql first: this file builds on its tables.
-- Safe to run more than once.
--
-- Private business records, like clients, invoices and quotations. Row level
-- security is on and there are NO policies, so the public (anon) key can read
-- and write nothing. Only the site's server, using SUPABASE_SERVICE_ROLE_KEY, can.

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'draft' check (status in ('draft', 'issued')),

  -- Which saved client it was written for. Kept if the client is later deleted.
  client_id uuid references public.clients (id) on delete set null,
  -- A copy of the client's name as it was on the certificate.
  client_name text not null default '',

  project text not null default '',
  po_ref text not null default '',
  scope text not null default '',
  completion_date date,

  -- [{ "name": "Master Bedroom", "items": [{ "description": "Wall Art", "qty": "1" }] }]
  -- qty is text: a number, or words such as "Lump sum".
  rooms jsonb not null default '[]'::jsonb,
  -- ["https://….public.blob.vercel-storage.com/certificates/….jpg"], in print order
  photos jsonb not null default '[]'::jsonb,

  -- The invoice this certificate was created from, if any.
  -- Kept (as null) if the invoice is later deleted.
  invoice_id uuid references public.invoices (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists certificates_created_at on public.certificates (created_at desc);
create index if not exists certificates_invoice_id on public.certificates (invoice_id);

alter table public.certificates enable row level security;

-- Tell the API layer about the new table straight away.
notify pgrst, 'reload schema';
