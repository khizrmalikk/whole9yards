import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { createProject, getPublicProjects, listAllProjects } from "@/lib/projects";
import { parseProjectInput } from "@/lib/validate";

/** Public: published projects. Signed in with ?all=1: drafts too. */
export async function GET(request: Request) {
  const wantsAll = new URL(request.url).searchParams.get("all") === "1";
  try {
    if (wantsAll && (await isAuthenticated())) {
      return NextResponse.json(await listAllProjects());
    }
    const { projects } = await getPublicProjects();
    return NextResponse.json(projects);
  } catch (error) {
    console.error("[api/projects] GET failed:", error);
    return NextResponse.json({ error: "Could not load projects." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });
  }
  const parsed = parseProjectInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    return NextResponse.json(await createProject(parsed.input), { status: 201 });
  } catch (error) {
    console.error("[api/projects] POST failed:", error);
    return NextResponse.json(
      { error: `Could not save the project. ${(error as Error).message}` },
      { status: 500 },
    );
  }
}
