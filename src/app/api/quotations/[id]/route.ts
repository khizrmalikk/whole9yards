import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteQuotation, getQuotation, updateQuotation } from "@/lib/quotations";
import { parseQuotationInput } from "@/lib/invoice-validate";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;
  try {
    const quotation = await getQuotation(id);
    if (!quotation) {
      return NextResponse.json({ error: "That quotation was not found." }, { status: 404 });
    }
    return NextResponse.json(quotation);
  } catch (error) {
    console.error("[api/quotations] GET one failed:", error);
    return NextResponse.json({ error: "Could not load the quotation." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;
  const parsed = parseQuotationInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    return NextResponse.json(await updateQuotation(id, parsed.input));
  } catch (error) {
    console.error("[api/quotations] PUT failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;

  try {
    await deleteQuotation(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/quotations] DELETE failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
