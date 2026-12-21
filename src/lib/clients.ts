import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { Client, ClientInput } from "@/types/client";

/**
 * Server-side data access for saved clients. Holds private business records,
 * so — unlike lib/gallery.ts — it uses the SERVICE ROLE key only and never
 * falls back to the public anon key. The `clients` table has row level
 * security on with no policies, so the anon key can read and write nothing.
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
  name: string;
  code: string;
  address: string | null;
  trn: string | null;
  created_at: string;
  updated_at: string;
};

function fromRow(row: Row): Client {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    address: row.address ?? "",
    trn: row.trn ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sortClients(clients: Client[]) {
  return [...clients].sort((a, b) => a.name.localeCompare(b.name));
}

/** The "duplicate key" code Postgres returns, surfaced as a human message. */
function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

/* -------------------------------------------------------------------------- */
/* Local JSON store (development without a service-role key)                  */
/* -------------------------------------------------------------------------- */

const localFile = path.join(process.cwd(), ".data", "clients.json");

async function readLocal(): Promise<Client[]> {
  try {
    return JSON.parse(await fs.readFile(localFile, "utf8")) as Client[];
  } catch {
    return [];
  }
}

async function writeLocal(clients: Client[]) {
  await fs.mkdir(path.dirname(localFile), { recursive: true });
  await fs.writeFile(localFile, JSON.stringify(clients, null, 2));
}

/* -------------------------------------------------------------------------- */
/* Reads                                                                      */
/* -------------------------------------------------------------------------- */

/** Every saved client, by name. Throws on failure. */
export async function listClients(): Promise<Client[]> {
  if (!hasDatabase) return sortClients(await readLocal());

  const { data, error } = await db().from("clients").select("*");
  if (error) throw new Error(error.message);
  return sortClients((data as Row[]).map(fromRow));
}

export async function getClient(id: string): Promise<Client | null> {
  if (!hasDatabase) {
    return (await readLocal()).find((c) => c.id === id) ?? null;
  }
  const { data, error } = await db().from("clients").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}

/* -------------------------------------------------------------------------- */
/* Writes                                                                     */
/* -------------------------------------------------------------------------- */

const CODE_TAKEN = "That short code is already used by another client.";

export async function createClient(input: ClientInput): Promise<Client> {
  if (!hasDatabase) {
    const clients = await readLocal();
    if (clients.some((c) => c.code.toUpperCase() === input.code.toUpperCase())) {
      throw new Error(CODE_TAKEN);
    }
    const now = new Date().toISOString();
    const created: Client = {
      id: randomUUID(),
      name: input.name,
      code: input.code,
      address: input.address,
      trn: input.trn,
      createdAt: now,
      updatedAt: now,
    };
    await writeLocal([...clients, created]);
    return created;
  }

  const { data, error } = await db()
    .from("clients")
    .insert({ name: input.name, code: input.code, address: input.address, trn: input.trn })
    .select()
    .single();
  if (error) throw new Error(isUniqueViolation(error) ? CODE_TAKEN : error.message);
  return fromRow(data as Row);
}

export async function updateClient(id: string, input: ClientInput): Promise<Client> {
  if (!hasDatabase) {
    const clients = await readLocal();
    const index = clients.findIndex((c) => c.id === id);
    if (index === -1) throw new Error("That client no longer exists.");
    if (
      clients.some((c) => c.id !== id && c.code.toUpperCase() === input.code.toUpperCase())
    ) {
      throw new Error(CODE_TAKEN);
    }
    const updated: Client = {
      ...clients[index],
      name: input.name,
      code: input.code,
      address: input.address,
      trn: input.trn,
      updatedAt: new Date().toISOString(),
    };
    clients[index] = updated;
    await writeLocal(clients);
    return updated;
  }

  const { data, error } = await db()
    .from("clients")
    .update({
      name: input.name,
      code: input.code,
      address: input.address,
      trn: input.trn,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(isUniqueViolation(error) ? CODE_TAKEN : error.message);
  return fromRow(data as Row);
}

export async function deleteClient(id: string): Promise<Client | null> {
  if (!hasDatabase) {
    const clients = await readLocal();
    const removed = clients.find((c) => c.id === id) ?? null;
    await writeLocal(clients.filter((c) => c.id !== id));
    return removed;
  }
  const { data, error } = await db().from("clients").delete().eq("id", id).select().maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}
