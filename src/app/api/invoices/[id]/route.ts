import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteInvoice, getInvoice, updateInvoice } from "@/lib/invoices";
import { parseInvoiceInput } from "@/lib/invoice-validate";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;
  try {
    const invoice = await getInvoice(id);
    if (!invoice) return NextResponse.json({ error: "That invoice was not found." }, { status: 404 });
    return NextResponse.json(invoice);
  } catch (error) {
    console.error("[api/invoices] GET one failed:", error);
    return NextResponse.json({ error: "Could not load the invoice." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;
  const parsed = parseInvoiceInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    return NextResponse.json(await updateInvoice(id, parsed.input));
  } catch (error) {
    console.error("[api/invoices] PUT failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;

  try {
    await deleteInvoice(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/invoices] DELETE failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
