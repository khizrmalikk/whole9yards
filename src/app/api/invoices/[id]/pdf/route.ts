import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { getInvoice } from "@/lib/invoices";
import { getStudioDetails, studioReady } from "@/lib/studio";
import { renderInvoicePdf } from "@/components/manager/invoice-pdf";

type Context = { params: Promise<{ id: string }> };

/**
 * A real PDF file, named after the invoice number. Recalculated on the server
 * from the saved invoice — totals sent by the browser are never trusted.
 */
export async function GET(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }

  if (!studioReady()) {
    return NextResponse.json(
      { error: "The studio's TRN, IBAN and account name must be set before a PDF can be made." },
      { status: 503 },
    );
  }

  const { id } = await params;

  let invoice;
  try {
    invoice = await getInvoice(id);
  } catch (error) {
    console.error("[api/invoices/pdf] load failed:", error);
    return NextResponse.json({ error: "Could not load the invoice." }, { status: 500 });
  }
  if (!invoice) {
    return NextResponse.json({ error: "That invoice was not found." }, { status: 404 });
  }

  try {
    const pdf = await renderInvoicePdf(invoice, getStudioDetails());
    const fileName = `${invoice.number || "invoice"}.pdf`.replace(/[^A-Za-z0-9._-]/g, "_");
    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[api/invoices/pdf] render failed:", error);
    const detail = error instanceof Error ? error.message : String(error);
    const build = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local";
    return NextResponse.json({ error: "Could not make the PDF.", detail, build }, { status: 500 });
  }
}
