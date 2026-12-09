import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { isAuthenticated } from "@/lib/auth";
import { deleteGalleryImage } from "@/lib/gallery";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;

  try {
    const removed = await deleteGalleryImage(id);

    // Tidy up the file in Vercel Blob. Best effort: a failure here leaves an
    // orphaned file but the row is already gone.
    if (
      removed &&
      process.env.BLOB_READ_WRITE_TOKEN &&
      removed.url.includes(".public.blob.vercel-storage.com")
    ) {
      await del(removed.url).catch((error) =>
        console.warn("[api/gallery] Could not delete image:", error),
      );
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/gallery] DELETE failed:", error);
    return NextResponse.json(
      { error: `Could not remove the image. ${(error as Error).message}` },
      { status: 500 },
    );
  }
}
