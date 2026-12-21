import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { deleteClient, updateClient } from "@/lib/clients";
import { parseClientInput } from "@/lib/invoice-validate";

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;
  const parsed = parseClientInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    return NextResponse.json(await updateClient(id, parsed.input));
  } catch (error) {
    console.error("[api/clients] PUT failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const { id } = await params;

  try {
    // Deleting a client never touches their past invoices (the invoice keeps
    // its own copy of the details, and client_id is set to null in the table).
    await deleteClient(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/clients] DELETE failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
