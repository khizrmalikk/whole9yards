import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createGalleryImages, getPublicGallery, listGalleryImages } from "@/lib/gallery";
import type { GalleryImageInput } from "@/types/gallery";

const isImageUrl = (value: unknown): value is string =>
  typeof value === "string" && (/^https:\/\//.test(value) || value.startsWith("/"));

/** Turns an untrusted body into a clean list of gallery inputs. */
function parseImages(body: unknown): GalleryImageInput[] | null {
  if (!body || typeof body !== "object") return null;
  const raw = (body as { images?: unknown }).images;
  if (!Array.isArray(raw)) return null;
  const images = raw
    .map((item): GalleryImageInput | null => {
      const data = (item ?? {}) as Record<string, unknown>;
      if (!isImageUrl(data.url)) return null;
      const caption = typeof data.caption === "string" ? data.caption.trim().slice(0, 300) : "";
      return { url: data.url, caption };
    })
    .filter((item): item is GalleryImageInput => item !== null)
    .slice(0, 100);
  return images.length > 0 ? images : null;
}

/** Public: every gallery image in display order. */
export async function GET() {
  try {
    const images = (await isAuthenticated()) ? await listGalleryImages() : await getPublicGallery();
    return NextResponse.json(images);
  } catch (error) {
    console.error("[api/gallery] GET failed:", error);
    return NextResponse.json({ error: "Could not load the gallery." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const images = parseImages(await request.json().catch(() => null));
  if (!images) return NextResponse.json({ error: "Send at least one image URL." }, { status: 400 });

  try {
    return NextResponse.json(await createGalleryImages(images), { status: 201 });
  } catch (error) {
    console.error("[api/gallery] POST failed:", error);
    return NextResponse.json(
      { error: `Could not save to the gallery. ${(error as Error).message}` },
      { status: 500 },
    );
  }
}
