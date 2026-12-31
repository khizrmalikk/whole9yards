import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { getQuotation } from "@/lib/quotations";
import { getStudioDetails, quotationStudioReady } from "@/lib/studio";
import { renderQuotationPdf } from "@/components/manager/quotation-pdf";

type Context = { params: Promise<{ id: string }> };

/**
 * A real PDF file, named after the quotation number (Quotation-103.pdf).
 * Recalculated on the server from the saved quotation — totals sent by the
 * browser are never trusted.
 */
export async function GET(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }

  if (!quotationStudioReady()) {
    return NextResponse.json(
      { error: "The studio's IBAN and account name must be set before a PDF can be made." },
      { status: 503 },
    );
  }

  const { id } = await params;

  let quotation;
  try {
    quotation = await getQuotation(id);
  } catch (error) {
    console.error("[api/quotations/pdf] load failed:", error);
    return NextResponse.json({ error: "Could not load the quotation." }, { status: 500 });
  }
  if (!quotation) {
    return NextResponse.json({ error: "That quotation was not found." }, { status: 404 });
  }

  try {
    const pdf = await renderQuotationPdf(quotation, getStudioDetails());
    const fileName = `Quotation-${quotation.number || "quotation"}.pdf`.replace(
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
    console.error("[api/quotations/pdf] render failed:", error);
    const detail = error instanceof Error ? error.message : String(error);
    const build = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local";
    return NextResponse.json({ error: "Could not make the PDF.", detail, build }, { status: 500 });
  }
}
