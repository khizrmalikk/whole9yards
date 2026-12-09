import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { reorderProjects } from "@/lib/projects";

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const ids: unknown = body?.ids;
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
    return NextResponse.json({ error: "Send the project ids in order." }, { status: 400 });
  }

  try {
    await reorderProjects(ids as string[]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/projects/reorder] failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
