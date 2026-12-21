import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createClient, listClients } from "@/lib/clients";
import { parseClientInput } from "@/lib/invoice-validate";

/** Every saved client. Private: signed-in only. */
export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  try {
    return NextResponse.json(await listClients());
  } catch (error) {
    console.error("[api/clients] GET failed:", error);
    return NextResponse.json({ error: "Could not load the clients." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const parsed = parseClientInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    return NextResponse.json(await createClient(parsed.input), { status: 201 });
  } catch (error) {
    console.error("[api/clients] POST failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
