import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createQuotation, listQuotations } from "@/lib/quotations";
import { parseQuotationInput } from "@/lib/invoice-validate";

/** Every quotation, newest first. Private: signed-in only. */
export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  try {
    return NextResponse.json(await listQuotations());
  } catch (error) {
    console.error("[api/quotations] GET failed:", error);
    return NextResponse.json({ error: "Could not load the quotations." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const parsed = parseQuotationInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    return NextResponse.json(await createQuotation(parsed.input), { status: 201 });
  } catch (error) {
    console.error("[api/quotations] POST failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
