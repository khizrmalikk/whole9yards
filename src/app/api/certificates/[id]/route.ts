import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { isAuthenticated } from "@/lib/auth";
import {
  deleteCertificate,
  getCertificate,
  updateCertificate,
} from "@/lib/certificates";
import { parseCertificateInput } from "@/lib/invoice-validate";

type Context = { params: Promise<{ id: string }> };

/**
 * Remove certificate photo blobs, best effort. A failure here leaves orphaned
 * files but the certificate change has already succeeded. Only touches Vercel
 * Blob URLs, and only when a write token is configured.
 */
async function removeBlobs(urls: string[]) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  const blobs = [...new Set(urls)].filter((url) =>
    url.includes(".public.blob.vercel-storage.com"),
  );
  if (blobs.length === 0) return;
  await del(blobs).catch((error) =>
    console.warn("[api/certificates] Could not delete photos:", error),
  );
}

export async function GET(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;
  try {
    const certificate = await getCertificate(id);
    if (!certificate) {
      return NextResponse.json({ error: "That certificate was not found." }, { status: 404 });
    }
    return NextResponse.json(certificate);
  } catch (error) {
    console.error("[api/certificates] GET one failed:", error);
    return NextResponse.json({ error: "Could not load the certificate." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;
  const parsed = parseCertificateInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const before = await getCertificate(id);
    const saved = await updateCertificate(id, parsed.input);
    // A photo dropped from a saved certificate is deleted once the save sticks.
    if (before) {
      const removed = before.photos.filter((url) => !saved.photos.includes(url));
      await removeBlobs(removed);
    }
    return NextResponse.json(saved);
  } catch (error) {
    console.error("[api/certificates] PUT failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;

  try {
    const deleted = await deleteCertificate(id);
    // Deleting a draft also removes its photo blobs.
    if (deleted) await removeBlobs(deleted.photos);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/certificates] DELETE failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
