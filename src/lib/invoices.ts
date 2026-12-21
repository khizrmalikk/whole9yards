import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import {
  INVOICES_BEFORE_SYSTEM,
  type Invoice,
  type InvoiceInput,
  type InvoiceLine,
} from "@/types/invoice";

/**
 * Server-side data access for invoices. Like lib/clients.ts, these are private
 * business records: SERVICE ROLE key only, never the anon key. The `invoices`
 * table has row level security on with no policies.
 *
 * Storage, in order of preference:
 *   1. Supabase (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
 *   2. A JSON file in .data/ (local development only, when no service key)
 *
 * Never import this from a client component.
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const hasDatabase = Boolean(supabaseUrl && serviceRoleKey);

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    client = createSupabaseClient(supabaseUrl!, serviceRoleKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

/* -------------------------------------------------------------------------- */
/* Row mapping                                                                */
/* -------------------------------------------------------------------------- */

type Row = {
  id: string;
  count: number;
  number: string;
  status: string;
  client_id: string | null;
  client_name: string | null;
  client_address: string | null;
  client_trn: string | null;
  quotation_id: string | null;
  project: string | null;
  subject: string | null;
  po_number: string | null;
  issue_date: string | null;
  due_date: string | null;
  lines: unknown;
  vat: boolean;
  stage: string;
  advance_percent: number | string;
  terms: string | null;
  created_at: string;
  updated_at: string;
};

/** Coerce stored JSON lines into clean InvoiceLine objects. */
function normalizeLines(value: unknown): InvoiceLine[] {
  if (!Array.isArray(value)) return [];
  return value.map((raw) => {
    const line = (raw ?? {}) as Record<string, unknown>;
    const percent =
      line.percent === "" || line.percent == null ? null : Number(line.percent) || 0;
    return {
      service: typeof line.service === "string" ? line.service : "",
      description: typeof line.description === "string" ? line.description : "",
      floor: typeof line.floor === "string" ? line.floor : String(line.floor ?? ""),
      percent,
      amount: Number(line.amount) || 0,
    };
  });
}

function fromRow(row: Row): Invoice {
  return {
    id: row.id,
    count: Number(row.count),
    number: row.number,
    status: row.status === "issued" ? "issued" : "draft",
    clientId: row.client_id,
    clientName: row.client_name ?? "",
    clientAddress: row.client_address ?? "",
    clientTrn: row.client_trn ?? "",
    quotationId: row.quotation_id ?? null,
    project: row.project ?? "",
    subject: row.subject ?? "",
    poNumber: row.po_number ?? "",
    issueDate: row.issue_date,
    dueDate: row.due_date,
    lines: normalizeLines(row.lines),
    vat: Boolean(row.vat),
    stage: row.stage === "final" ? "final" : "advance",
    advancePercent: Number(row.advance_percent) || 0,
    terms: row.terms ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Newest first, the order the list shows. */
function sortInvoices(invoices: Invoice[]) {
  return [...invoices].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

function toInsert(input: InvoiceInput) {
  return {
    count: input.count,
    number: input.number,
    status: input.status,
    client_id: input.clientId,
    client_name: input.clientName,
    client_address: input.clientAddress,
    client_trn: input.clientTrn,
    quotation_id: input.quotationId,
    project: input.project,
    subject: input.subject,
    po_number: input.poNumber,
    issue_date: input.issueDate,
    due_date: input.dueDate,
    lines: input.lines,
    vat: input.vat,
    stage: input.stage,
    advance_percent: input.advancePercent,
    terms: input.terms,
  };
}

function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

const NUMBER_TAKEN = "That invoice number or count is already used. Choose another.";

/* -------------------------------------------------------------------------- */
/* Local JSON store (development without a service-role key)                  */
/* -------------------------------------------------------------------------- */

const localFile = path.join(process.cwd(), ".data", "invoices.json");

async function readLocal(): Promise<Invoice[]> {
  try {
    return JSON.parse(await fs.readFile(localFile, "utf8")) as Invoice[];
  } catch {
    return [];
  }
}

async function writeLocal(invoices: Invoice[]) {
  await fs.mkdir(path.dirname(localFile), { recursive: true });
  await fs.writeFile(localFile, JSON.stringify(invoices, null, 2));
}

/* -------------------------------------------------------------------------- */
/* Reads                                                                      */
/* -------------------------------------------------------------------------- */

export async function listInvoices(): Promise<Invoice[]> {
  if (!hasDatabase) return sortInvoices(await readLocal());

  const { data, error } = await db().from("invoices").select("*");
  if (error) throw new Error(error.message);
  return sortInvoices((data as Row[]).map(fromRow));
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  if (!hasDatabase) {
    return (await readLocal()).find((invoice) => invoice.id === id) ?? null;
  }
  const { data, error } = await db().from("invoices").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}

/**
 * The count to suggest for the next invoice: the highest count among saved
 * invoices (or 117 if there are none) plus one. One running number across all
 * clients, so the first invoice made here is 118.
 */
export async function suggestNextCount(): Promise<number> {
  const invoices = await listInvoices();
  const highest = invoices.reduce(
    (max, invoice) => Math.max(max, invoice.count),
    INVOICES_BEFORE_SYSTEM,
  );
  return highest + 1;
}

/* -------------------------------------------------------------------------- */
/* Writes                                                                     */
/* -------------------------------------------------------------------------- */

export async function createInvoice(input: InvoiceInput): Promise<Invoice> {
  if (!hasDatabase) {
    const invoices = await readLocal();
    if (
      invoices.some(
        (invoice) =>
          invoice.count === input.count ||
          invoice.number.toUpperCase() === input.number.toUpperCase(),
      )
    ) {
      throw new Error(NUMBER_TAKEN);
    }
    const now = new Date().toISOString();
    const created: Invoice = {
      id: randomUUID(),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    await writeLocal([created, ...invoices]);
    return created;
  }

  const { data, error } = await db().from("invoices").insert(toInsert(input)).select().single();
  if (error) throw new Error(isUniqueViolation(error) ? NUMBER_TAKEN : error.message);
  return fromRow(data as Row);
}

export async function updateInvoice(id: string, input: InvoiceInput): Promise<Invoice> {
  if (!hasDatabase) {
    const invoices = await readLocal();
    const index = invoices.findIndex((invoice) => invoice.id === id);
    if (index === -1) throw new Error("That invoice no longer exists.");
    if (
      invoices.some(
        (invoice) =>
          invoice.id !== id &&
          (invoice.count === input.count ||
            invoice.number.toUpperCase() === input.number.toUpperCase()),
      )
    ) {
      throw new Error(NUMBER_TAKEN);
    }
    const updated: Invoice = {
      ...invoices[index],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    invoices[index] = updated;
    await writeLocal(invoices);
    return updated;
  }

  const { data, error } = await db()
    .from("invoices")
    .update({ ...toInsert(input), updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(isUniqueViolation(error) ? NUMBER_TAKEN : error.message);
  return fromRow(data as Row);
}

/** Only drafts can be deleted. Removing a client never touches past invoices. */
export async function deleteInvoice(id: string): Promise<Invoice | null> {
  const existing = await getInvoice(id);
  if (!existing) return null;
  if (existing.status !== "draft") {
    throw new Error("Only drafts can be deleted. This invoice has been issued.");
  }

  if (!hasDatabase) {
    const invoices = await readLocal();
    await writeLocal(invoices.filter((invoice) => invoice.id !== id));
    return existing;
  }
  const { data, error } = await db()
    .from("invoices")
    .delete()
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}
