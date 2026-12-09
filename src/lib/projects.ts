import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { unstable_cache, revalidateTag } from "next/cache";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { sampleProjects } from "@/lib/sample-projects";
import { CATEGORIES, type Category, type Project, type ProjectInput } from "@/types/project";

/**
 * Server-side data access for projects. Never import this from a client
 * component: it can hold the Supabase service-role key.
 *
 * Storage, in order of preference:
 *   1. Supabase (NEXT_PUBLIC_SUPABASE_URL + a key)
 *   2. A JSON file in .data/ (local development without a database)
 */

const CACHE_TAG = "projects";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// The service-role key bypasses row level security, so writes work even with
// strict policies. Falls back to the anon key to match the original setup.
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const hasDatabase = Boolean(supabaseUrl && supabaseKey);

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    client = createClient(supabaseUrl!, supabaseKey!, {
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
  title: string;
  description: string;
  category: string;
  type: string | null;
  size: string | null;
  location: string | null;
  thumbnail: string | null;
  pictures: string[] | null;
  created_at: string;
  // Added by supabase-migration-2026.sql. Optional so the site keeps
  // working if the migration has not been run yet.
  status?: string | null;
  featured?: boolean | null;
  sort_order?: number | null;
  year?: string | null;
};

/** Columns that only exist after the migration. */
const EXTENDED_COLUMNS = ["status", "featured", "sort_order", "year"] as const;

function fromRow(row: Row): Project {
  const category = (CATEGORIES as readonly string[]).includes(row.category)
    ? (row.category as Category)
    : "Residential";
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    category,
    type: row.type ?? "",
    size: row.size ?? "",
    location: row.location ?? "",
    thumbnail: row.thumbnail ?? "",
    pictures: row.pictures ?? [],
    year: row.year ?? "",
    status: row.status === "draft" ? "draft" : "published",
    featured: Boolean(row.featured),
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
  };
}

function toRow(input: Partial<ProjectInput> & { sortOrder?: number }) {
  const row: Record<string, unknown> = {};
  if (input.title !== undefined) row.title = input.title;
  if (input.description !== undefined) row.description = input.description;
  if (input.category !== undefined) row.category = input.category;
  if (input.type !== undefined) row.type = input.type;
  if (input.size !== undefined) row.size = input.size;
  if (input.location !== undefined) row.location = input.location;
  if (input.thumbnail !== undefined) row.thumbnail = input.thumbnail;
  if (input.pictures !== undefined) row.pictures = input.pictures;
  if (input.year !== undefined) row.year = input.year;
  if (input.status !== undefined) row.status = input.status;
  if (input.featured !== undefined) row.featured = input.featured;
  if (input.sortOrder !== undefined) row.sort_order = input.sortOrder;
  return row;
}

function withoutExtended(row: Record<string, unknown>) {
  const copy = { ...row };
  for (const column of EXTENDED_COLUMNS) delete copy[column];
  return copy;
}

/** True when Postgres/PostgREST says a column we sent does not exist. */
function isMissingColumn(error: { code?: string } | null) {
  return error?.code === "PGRST204" || error?.code === "42703";
}

function sortProjects(projects: Project[]) {
  return [...projects].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/** Newer projects get a lower number, so they land at the top by default. */
function defaultSortOrder() {
  return -Math.floor(Date.now() / 60000);
}

/* -------------------------------------------------------------------------- */
/* Local JSON store (development without Supabase)                            */
/* -------------------------------------------------------------------------- */

const localFile = path.join(process.cwd(), ".data", "projects.json");

async function readLocal(): Promise<Project[]> {
  try {
    return JSON.parse(await fs.readFile(localFile, "utf8")) as Project[];
  } catch {
    return [];
  }
}

async function writeLocal(projects: Project[]) {
  await fs.mkdir(path.dirname(localFile), { recursive: true });
  await fs.writeFile(localFile, JSON.stringify(projects, null, 2));
}

/* -------------------------------------------------------------------------- */
/* Reads                                                                      */
/* -------------------------------------------------------------------------- */

/** Every project, drafts included. For the portfolio manager. Throws on failure. */
export async function listAllProjects(): Promise<Project[]> {
  if (!hasDatabase) return sortProjects(await readLocal());

  const { data, error } = await db().from("projects").select("*");
  if (error) throw new Error(error.message);
  return sortProjects((data as Row[]).map(fromRow));
}

const cachedPublished = unstable_cache(
  async () => (await listAllProjects()).filter((p) => p.status === "published"),
  ["published-projects"],
  { tags: [CACHE_TAG], revalidate: 300 },
);

/**
 * Published projects for the public site. If the database is unreachable or
 * empty, falls back to placeholder projects and says so via `isSample`.
 */
export async function getPublicProjects(): Promise<{
  projects: Project[];
  isSample: boolean;
}> {
  try {
    const projects = await cachedPublished();
    if (projects.length > 0) return { projects, isSample: false };
  } catch (error) {
    console.error("[projects] Could not load projects:", error);
  }
  return { projects: sampleProjects, isSample: true };
}

/** One project by id, or null. Includes drafts: callers decide who may see them. */
export async function getProject(id: string): Promise<Project | null> {
  const sample = sampleProjects.find((p) => p.id === id);
  if (sample) {
    const { isSample } = await getPublicProjects();
    return isSample ? sample : null;
  }

  if (!hasDatabase) {
    return (await readLocal()).find((p) => p.id === id) ?? null;
  }

  // Ids are UUIDs. Anything else cannot exist, and would make Postgres error.
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  const { data, error } = await db().from("projects").select("*").eq("id", id).maybeSingle();
  if (error) {
    console.error("[projects] Could not load project:", error.message);
    return null;
  }
  return data ? fromRow(data as Row) : null;
}

/* -------------------------------------------------------------------------- */
/* Writes                                                                     */
/* -------------------------------------------------------------------------- */

function refresh() {
  revalidateTag(CACHE_TAG);
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const sortOrder = defaultSortOrder();

  if (!hasDatabase) {
    const project: Project = {
      ...input,
      id: randomUUID(),
      sortOrder,
      createdAt: new Date().toISOString(),
    };
    await writeLocal([...(await readLocal()), project]);
    refresh();
    return project;
  }

  const row = toRow({ ...input, sortOrder });
  let result = await db().from("projects").insert([row]).select().single();
  if (isMissingColumn(result.error)) {
    result = await db()
      .from("projects")
      .insert([withoutExtended(row)])
      .select()
      .single();
  }
  if (result.error) throw new Error(result.error.message);
  refresh();
  return fromRow(result.data as Row);
}

export async function updateProject(id: string, input: Partial<ProjectInput>): Promise<Project> {
  if (!hasDatabase) {
    const projects = await readLocal();
    const index = projects.findIndex((p) => p.id === id);
    if (index === -1) throw new Error("Project not found");
    projects[index] = { ...projects[index], ...input };
    await writeLocal(projects);
    refresh();
    return projects[index];
  }

  const row = toRow(input);
  let result = await db().from("projects").update(row).eq("id", id).select().single();
  if (isMissingColumn(result.error)) {
    const basic = withoutExtended(row);
    if (Object.keys(basic).length === 0) {
      throw new Error(
        "This needs the new database fields. Run supabase-migration-2026.sql in Supabase first.",
      );
    }
    result = await db().from("projects").update(basic).eq("id", id).select().single();
  }
  if (result.error) throw new Error(result.error.message);
  refresh();
  return fromRow(result.data as Row);
}

export async function deleteProject(id: string): Promise<void> {
  if (!hasDatabase) {
    await writeLocal((await readLocal()).filter((p) => p.id !== id));
    refresh();
    return;
  }
  const { error } = await db().from("projects").delete().eq("id", id);
  if (error) throw new Error(error.message);
  refresh();
}

/** Save a manual order. `ids` is the full list, first item shown first. */
export async function reorderProjects(ids: string[]): Promise<void> {
  if (!hasDatabase) {
    const projects = await readLocal();
    for (const project of projects) {
      const index = ids.indexOf(project.id);
      if (index !== -1) project.sortOrder = index;
    }
    await writeLocal(projects);
    refresh();
    return;
  }

  const results = await Promise.all(
    ids.map((id, index) => db().from("projects").update({ sort_order: index }).eq("id", id)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) {
    throw new Error(
      isMissingColumn(failed.error)
        ? "Ordering needs the new database fields. Run supabase-migration-2026.sql in Supabase first."
        : failed.error.message,
    );
  }
  refresh();
}
