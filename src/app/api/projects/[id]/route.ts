import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { isAuthenticated } from "@/lib/auth";
import { deleteProject, getProject, updateProject } from "@/lib/projects";
import { parseProjectInput } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };

const unauthorized = () =>
  NextResponse.json({ error: "Sign in again to continue." }, { status: 401 });

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project || (project.status === "draft" && !(await isAuthenticated()))) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  return NextResponse.json(project);
}

/** Full update from the editor. */
export async function PUT(request: Request, { params }: Context) {
  if (!(await isAuthenticated())) return unauthorized();
  const { id } = await params;
  const parsed = parseProjectInput(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    return NextResponse.json(await updateProject(id, parsed.input));
  } catch (error) {
    console.error("[api/projects] PUT failed:", error);
    return NextResponse.json(
      { error: `Could not save the project. ${(error as Error).message}` },
      { status: 500 },
    );
  }
}

/** Quick toggles from the list: published/draft and featured. */
export async function PATCH(request: Request, { params }: Context) {
  if (!(await isAuthenticated())) return unauthorized();
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  const changes: { status?: "draft" | "published"; featured?: boolean } = {};
  if (body?.status === "draft" || body?.status === "published") changes.status = body.status;
  if (typeof body?.featured === "boolean") changes.featured = body.featured;
  if (Object.keys(changes).length === 0) {
    return NextResponse.json({ error: "Nothing to change." }, { status: 400 });
  }

  if (changes.status === "published") {
    const current = await getProject(id);
    if (current && !current.thumbnail) {
      return NextResponse.json({ error: "Add a cover image before publishing." }, { status: 400 });
    }
  }

  try {
    return NextResponse.json(await updateProject(id, changes));
  } catch (error) {
    console.error("[api/projects] PATCH failed:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  if (!(await isAuthenticated())) return unauthorized();
  const { id } = await params;

  try {
    const project = await getProject(id);
    await deleteProject(id);

    // Tidy up the project's images in Vercel Blob. Best effort: a failure
    // here leaves orphaned files but the project is already gone.
    if (project && process.env.BLOB_READ_WRITE_TOKEN) {
      const urls = [project.thumbnail, ...project.pictures].filter((url) =>
        url.includes(".public.blob.vercel-storage.com"),
      );
      if (urls.length > 0) {
        await del([...new Set(urls)]).catch((error) =>
          console.warn("[api/projects] Could not delete images:", error),
        );
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/projects] DELETE failed:", error);
    return NextResponse.json(
      { error: `Could not delete the project. ${(error as Error).message}` },
      { status: 500 },
    );
  }
}
