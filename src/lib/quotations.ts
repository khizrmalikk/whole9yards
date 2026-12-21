import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import {
  QUOTATIONS_BEFORE_SYSTEM,
  type Quotation,
  type QuotationInput,
  type QuotationItem,
} from "@/types/quotation";

/**
 * Server-side data access for quotations. Like lib/invoices.ts, these are
 * private business records: SERVICE ROLE key only, never the anon key. The
 * `quotations` table has row level security on with no policies.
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
  quote_date: string | null;
  items: unknown;
  vat: boolean;
  terms: string | null;
  created_at: string;
  updated_at: string;
};

/** Coerce stored JSON items into clean QuotationItem objects. */
function normalizeItems(value: unknown): QuotationItem[] {
  if (!Array.isArray(value)) return [];
  return value.map((raw) => {
    const item = (raw ?? {}) as Record<string, unknown>;
    return {
      description: typeof item.description === "string" ? item.description : "",
      qty: Number(item.qty) || 0,
      price: Number(item.price) || 0,
    };
  });
}

function fromRow(row: Row): Quotation {
  return {
    id: row.id,
    count: Number(row.count),
    number: row.number,
    status: row.status === "issued" ? "issued" : "draft",
    clientId: row.client_id,
    clientName: row.client_name ?? "",
    clientAddress: row.client_address ?? "",
    quoteDate: row.quote_date,
    items: normalizeItems(row.items),
    vat: Boolean(row.vat),
    terms: row.terms ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Newest first, the order the list shows. */
function sortQuotations(quotations: Quotation[]) {
  return [...quotations].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

function toInsert(input: QuotationInput) {
  return {
    count: input.count,
    number: input.number,
    status: input.status,
    client_id: input.clientId,
    client_name: input.clientName,
    client_address: input.clientAddress,
    quote_date: input.quoteDate,
    items: input.items,
    vat: input.vat,
    terms: input.terms,
  };
}

function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

const NUMBER_TAKEN = "That quotation number or count is already used. Choose another.";

/* -------------------------------------------------------------------------- */
/* Local JSON store (development without a service-role key)                  */
/* -------------------------------------------------------------------------- */

const localFile = path.join(process.cwd(), ".data", "quotations.json");

async function readLocal(): Promise<Quotation[]> {
  try {
    return JSON.parse(await fs.readFile(localFile, "utf8")) as Quotation[];
  } catch {
    return [];
  }
}

async function writeLocal(quotations: Quotation[]) {
  await fs.mkdir(path.dirname(localFile), { recursive: true });
  await fs.writeFile(localFile, JSON.stringify(quotations, null, 2));
}

/* -------------------------------------------------------------------------- */
/* Reads                                                                      */
/* -------------------------------------------------------------------------- */

export async function listQuotations(): Promise<Quotation[]> {
  if (!hasDatabase) return sortQuotations(await readLocal());

  const { data, error } = await db().from("quotations").select("*");
  if (error) throw new Error(error.message);
  return sortQuotations((data as Row[]).map(fromRow));
}

export async function getQuotation(id: string): Promise<Quotation | null> {
  if (!hasDatabase) {
    return (await readLocal()).find((quotation) => quotation.id === id) ?? null;
  }
  const { data, error } = await db().from("quotations").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}

/**
 * The count to suggest next: the highest count among saved quotations (or 102
 * if there are none) plus one. Separate from the invoice count.
 */
export async function suggestNextCount(): Promise<number> {
  const quotations = await listQuotations();
  const highest = quotations.reduce(
    (max, quotation) => Math.max(max, quotation.count),
    QUOTATIONS_BEFORE_SYSTEM,
  );
  return highest + 1;
}

/* -------------------------------------------------------------------------- */
/* Writes                                                                     */
/* -------------------------------------------------------------------------- */

export async function createQuotation(input: QuotationInput): Promise<Quotation> {
  if (!hasDatabase) {
    const quotations = await readLocal();
    if (
      quotations.some(
        (quotation) =>
          quotation.count === input.count ||
          quotation.number.toUpperCase() === input.number.toUpperCase(),
      )
    ) {
      throw new Error(NUMBER_TAKEN);
    }
    const now = new Date().toISOString();
    const created: Quotation = {
      id: randomUUID(),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    await writeLocal([created, ...quotations]);
    return created;
  }

  const { data, error } = await db().from("quotations").insert(toInsert(input)).select().single();
  if (error) throw new Error(isUniqueViolation(error) ? NUMBER_TAKEN : error.message);
  return fromRow(data as Row);
}

export async function updateQuotation(id: string, input: QuotationInput): Promise<Quotation> {
  if (!hasDatabase) {
    const quotations = await readLocal();
    const index = quotations.findIndex((quotation) => quotation.id === id);
    if (index === -1) throw new Error("That quotation no longer exists.");
    if (
      quotations.some(
        (quotation) =>
          quotation.id !== id &&
          (quotation.count === input.count ||
            quotation.number.toUpperCase() === input.number.toUpperCase()),
      )
    ) {
      throw new Error(NUMBER_TAKEN);
    }
    const updated: Quotation = {
      ...quotations[index],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    quotations[index] = updated;
    await writeLocal(quotations);
    return updated;
  }

  const { data, error } = await db()
    .from("quotations")
    .update({ ...toInsert(input), updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(isUniqueViolation(error) ? NUMBER_TAKEN : error.message);
  return fromRow(data as Row);
}

/** Only drafts can be deleted. Deleting a quotation never deletes its invoices. */
export async function deleteQuotation(id: string): Promise<Quotation | null> {
  const existing = await getQuotation(id);
  if (!existing) return null;
  if (existing.status !== "draft") {
    throw new Error("Only drafts can be deleted. This quotation has been issued.");
  }

  if (!hasDatabase) {
    const quotations = await readLocal();
    await writeLocal(quotations.filter((quotation) => quotation.id !== id));
    return existing;
  }
  const { data, error } = await db()
    .from("quotations")
    .delete()
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}
