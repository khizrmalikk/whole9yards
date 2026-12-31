import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { getCertificate } from "@/lib/certificates";
import { getStudioDetails } from "@/lib/studio";
import { renderCertificatePdf } from "@/components/manager/certificate-pdf";

type Context = { params: Promise<{ id: string }> };

/**
 * A real PDF file, named after the project. Rendered on the server from the
 * saved certificate. Signed-in only, including this route: it fetches the
 * stored photo URLs server-side, so the certificate must never be public.
 */
export async function GET(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }

  const { id } = await params;

  let certificate;
  try {
    certificate = await getCertificate(id);
  } catch (error) {
    console.error("[api/certificates/pdf] load failed:", error);
    return NextResponse.json({ error: "Could not load the certificate." }, { status: 500 });
  }
  if (!certificate) {
    return NextResponse.json({ error: "That certificate was not found." }, { status: 404 });
  }

  try {
    const pdf = await renderCertificatePdf(certificate, getStudioDetails());
    const fileName = `Certificate-of-Completion-${certificate.project || "certificate"}.pdf`.replace(
      /[^A-Za-z0-9._-]/g,
      "_",
    );
    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[api/certificates/pdf] render failed:", error);
    const detail = error instanceof Error ? error.message : String(error);
    const build = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local";
    return NextResponse.json({ error: "Could not make the PDF.", detail, build }, { status: 500 });
  }
}
