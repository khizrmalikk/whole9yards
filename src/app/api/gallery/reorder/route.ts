import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { reorderGallery } from "@/lib/gallery";

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const ids: unknown = body?.ids;
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
    return NextResponse.json({ error: "Send the image ids in order." }, { status: 400 });
  }

  try {
    await reorderGallery(ids as string[]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/gallery/reorder] failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
