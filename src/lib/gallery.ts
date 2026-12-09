import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { unstable_cache, revalidateTag } from "next/cache";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { GalleryImage, GalleryImageInput } from "@/types/gallery";

/**
 * Server-side data access for the standalone gallery. Mirrors lib/projects.ts.
 * Never import this from a client component: it can hold the service-role key.
 *
 * Storage, in order of preference:
 *   1. Supabase (NEXT_PUBLIC_SUPABASE_URL + a key)
 *   2. A JSON file in .data/ (local development without a database)
 */

const CACHE_TAG = "gallery";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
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
  url: string;
  caption: string | null;
  sort_order: number | null;
  created_at: string;
};

function fromRow(row: Row): GalleryImage {
  return {
    id: row.id,
    url: row.url,
    caption: row.caption ?? "",
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
  };
}

function sortImages(images: GalleryImage[]) {
  return [...images].sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

/** Newer images get a higher number, so they land at the end by default. */
function defaultSortOrder() {
  return Math.floor(Date.now() / 1000);
}

/* -------------------------------------------------------------------------- */
/* Local JSON store (development without Supabase)                            */
/* -------------------------------------------------------------------------- */

const localFile = path.join(process.cwd(), ".data", "gallery.json");

async function readLocal(): Promise<GalleryImage[]> {
  try {
    return JSON.parse(await fs.readFile(localFile, "utf8")) as GalleryImage[];
  } catch {
    return [];
  }
}

async function writeLocal(images: GalleryImage[]) {
  await fs.mkdir(path.dirname(localFile), { recursive: true });
  await fs.writeFile(localFile, JSON.stringify(images, null, 2));
}

/* -------------------------------------------------------------------------- */
/* Reads                                                                      */
/* -------------------------------------------------------------------------- */

/** Every gallery image, in display order. For the manager. Throws on failure. */
export async function listGalleryImages(): Promise<GalleryImage[]> {
  if (!hasDatabase) return sortImages(await readLocal());

  const { data, error } = await db().from("gallery").select("*");
  if (error) throw new Error(error.message);
  return sortImages((data as Row[]).map(fromRow));
}

const cachedGallery = unstable_cache(async () => listGalleryImages(), ["gallery-all"], {
  tags: [CACHE_TAG],
  revalidate: 300,
});

/** Gallery images for the public page. Returns [] if the table is unreachable. */
export async function getPublicGallery(): Promise<GalleryImage[]> {
  try {
    return await cachedGallery();
  } catch (error) {
    console.error("[gallery] Could not load gallery:", error);
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/* Writes                                                                     */
/* -------------------------------------------------------------------------- */

function refresh() {
  revalidateTag(CACHE_TAG);
}

/** Add one or more images. Returns the created rows, in the order given. */
export async function createGalleryImages(inputs: GalleryImageInput[]): Promise<GalleryImage[]> {
  if (inputs.length === 0) return [];
  const base = defaultSortOrder();

  if (!hasDatabase) {
    const now = Date.now();
    const created = inputs.map((input, index) => ({
      id: randomUUID(),
      url: input.url,
      caption: input.caption ?? "",
      sortOrder: base + index,
      createdAt: new Date(now + index).toISOString(),
    }));
    await writeLocal([...(await readLocal()), ...created]);
    refresh();
    return created;
  }

  const rows = inputs.map((input, index) => ({
    url: input.url,
    caption: input.caption ?? "",
    sort_order: base + index,
  }));
  const { data, error } = await db().from("gallery").insert(rows).select();
  if (error) throw new Error(error.message);
  refresh();
  return (data as Row[]).map(fromRow);
}

export async function deleteGalleryImage(id: string): Promise<GalleryImage | null> {
  if (!hasDatabase) {
    const images = await readLocal();
    const removed = images.find((image) => image.id === id) ?? null;
    await writeLocal(images.filter((image) => image.id !== id));
    refresh();
    return removed;
  }
  const { data, error } = await db().from("gallery").delete().eq("id", id).select().maybeSingle();
  if (error) throw new Error(error.message);
  refresh();
  return data ? fromRow(data as Row) : null;
}

/** Save a manual order. `ids` is the full list, first item shown first. */
export async function reorderGallery(ids: string[]): Promise<void> {
  if (!hasDatabase) {
    const images = await readLocal();
    for (const image of images) {
      const index = ids.indexOf(image.id);
      if (index !== -1) image.sortOrder = index;
    }
    await writeLocal(images);
    refresh();
    return;
  }

  const results = await Promise.all(
    ids.map((id, index) => db().from("gallery").update({ sort_order: index }).eq("id", id)),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(failed.error.message);
  refresh();
}
