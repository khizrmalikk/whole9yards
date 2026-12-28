import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createCertificate, listCertificates } from "@/lib/certificates";
import { parseCertificateInput } from "@/lib/invoice-validate";

/** Every certificate, newest first. Private: signed-in only. */
export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  try {
    return NextResponse.json(await listCertificates());
  } catch (error) {
    console.error("[api/certificates] GET failed:", error);
    return NextResponse.json({ error: "Could not load the certificates." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const parsed = parseCertificateInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    return NextResponse.json(await createCertificate(parsed.input), { status: 201 });
  } catch (error) {
    console.error("[api/certificates] POST failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}
