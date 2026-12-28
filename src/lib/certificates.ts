import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type {
  Certificate,
  CertificateInput,
  CertificateItem,
  CertificateRoom,
} from "@/types/certificate";

/**
 * Server-side data access for certificates of completion. Like lib/invoices.ts
 * and lib/quotations.ts, these are private business records: SERVICE ROLE key
 * only, never the anon key. The `certificates` table has row level security on
 * with no policies.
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
  status: string;
  client_id: string | null;
  client_name: string | null;
  project: string | null;
  po_ref: string | null;
  scope: string | null;
  completion_date: string | null;
  rooms: unknown;
  photos: unknown;
  invoice_id: string | null;
  created_at: string;
  updated_at: string;
};

/** Coerce stored JSON rooms into clean CertificateRoom objects. */
function normalizeRooms(value: unknown): CertificateRoom[] {
  if (!Array.isArray(value)) return [];
  return value.map((rawRoom) => {
    const room = (rawRoom ?? {}) as Record<string, unknown>;
    const items = Array.isArray(room.items) ? room.items : [];
    return {
      name: typeof room.name === "string" ? room.name : "",
      items: items.map((rawItem): CertificateItem => {
        const item = (rawItem ?? {}) as Record<string, unknown>;
        return {
          description: typeof item.description === "string" ? item.description : "",
          qty: typeof item.qty === "string" ? item.qty : String(item.qty ?? ""),
        };
      }),
    };
  });
}

function normalizePhotos(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((url): url is string => typeof url === "string");
}

function fromRow(row: Row): Certificate {
  return {
    id: row.id,
    status: row.status === "issued" ? "issued" : "draft",
    clientId: row.client_id,
    clientName: row.client_name ?? "",
    project: row.project ?? "",
    poRef: row.po_ref ?? "",
    scope: row.scope ?? "",
    completionDate: row.completion_date,
    rooms: normalizeRooms(row.rooms),
    photos: normalizePhotos(row.photos),
    invoiceId: row.invoice_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Newest first, the order the list shows. */
function sortCertificates(certificates: Certificate[]) {
  return [...certificates].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

function toInsert(input: CertificateInput) {
  return {
    status: input.status,
    client_id: input.clientId,
    client_name: input.clientName,
    project: input.project,
    po_ref: input.poRef,
    scope: input.scope,
    completion_date: input.completionDate,
    rooms: input.rooms,
    photos: input.photos,
    invoice_id: input.invoiceId,
  };
}

/* -------------------------------------------------------------------------- */
/* Local JSON store (development without a service-role key)                  */
/* -------------------------------------------------------------------------- */

const localFile = path.join(process.cwd(), ".data", "certificates.json");

async function readLocal(): Promise<Certificate[]> {
  try {
    return JSON.parse(await fs.readFile(localFile, "utf8")) as Certificate[];
  } catch {
    return [];
  }
}

async function writeLocal(certificates: Certificate[]) {
  await fs.mkdir(path.dirname(localFile), { recursive: true });
  await fs.writeFile(localFile, JSON.stringify(certificates, null, 2));
}

/* -------------------------------------------------------------------------- */
/* Reads                                                                      */
/* -------------------------------------------------------------------------- */

export async function listCertificates(): Promise<Certificate[]> {
  if (!hasDatabase) return sortCertificates(await readLocal());

  const { data, error } = await db().from("certificates").select("*");
  if (error) throw new Error(error.message);
  return sortCertificates((data as Row[]).map(fromRow));
}

export async function getCertificate(id: string): Promise<Certificate | null> {
  if (!hasDatabase) {
    return (await readLocal()).find((certificate) => certificate.id === id) ?? null;
  }
  const { data, error } = await db().from("certificates").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}

/* -------------------------------------------------------------------------- */
/* Writes                                                                     */
/* -------------------------------------------------------------------------- */

export async function createCertificate(input: CertificateInput): Promise<Certificate> {
  if (!hasDatabase) {
    const certificates = await readLocal();
    const now = new Date().toISOString();
    const created: Certificate = {
      id: randomUUID(),
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    await writeLocal([created, ...certificates]);
    return created;
  }

  const { data, error } = await db().from("certificates").insert(toInsert(input)).select().single();
  if (error) throw new Error(error.message);
  return fromRow(data as Row);
}

export async function updateCertificate(
  id: string,
  input: CertificateInput,
): Promise<Certificate> {
  if (!hasDatabase) {
    const certificates = await readLocal();
    const index = certificates.findIndex((certificate) => certificate.id === id);
    if (index === -1) throw new Error("That certificate no longer exists.");
    const updated: Certificate = {
      ...certificates[index],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    certificates[index] = updated;
    await writeLocal(certificates);
    return updated;
  }

  const { data, error } = await db()
    .from("certificates")
    .update({ ...toInsert(input), updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return fromRow(data as Row);
}

/** Only drafts can be deleted. Deleting a certificate never deletes its invoice. */
export async function deleteCertificate(id: string): Promise<Certificate | null> {
  const existing = await getCertificate(id);
  if (!existing) return null;
  if (existing.status !== "draft") {
    throw new Error("Only drafts can be deleted. This certificate has been issued.");
  }

  if (!hasDatabase) {
    const certificates = await readLocal();
    await writeLocal(certificates.filter((certificate) => certificate.id !== id));
    return existing;
  }
  const { data, error } = await db()
    .from("certificates")
    .delete()
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}
