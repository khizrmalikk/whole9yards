import { NextResponse } from "next/server";
import { checkPassword, isAuthConfigured, startSession } from "@/lib/auth";

export async function POST(request: Request) {
  if (!isAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          "No password is set. Add PORTFOLIO_MANAGER_PASSWORD to the site's environment variables.",
      },
      { status: 503 },
    );
  }

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";

  if (!checkPassword(password)) {
    // Slow down guessing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return NextResponse.json({ error: "That password isn't right." }, { status: 401 });
  }

  await startSession();
  return NextResponse.json({ ok: true });
}
