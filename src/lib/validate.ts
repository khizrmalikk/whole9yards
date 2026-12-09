import { CATEGORIES, type Category, type ProjectInput } from "@/types/project";

const text = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const isImageUrl = (value: unknown): value is string =>
  typeof value === "string" && (/^https:\/\//.test(value) || value.startsWith("/"));

/**
 * Turns an untrusted request body into a clean ProjectInput.
 * Returns an error message instead when something required is missing.
 */
export function parseProjectInput(
  body: unknown,
): { ok: true; input: ProjectInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Nothing was sent." };
  }
  const data = body as Record<string, unknown>;

  const title = text(data.title, 255);
  const description = text(data.description, 5000);
  if (!title) return { ok: false, error: "Add a title." };
  if (!description) return { ok: false, error: "Add a description." };

  const category = (CATEGORIES as readonly string[]).includes(data.category as string)
    ? (data.category as Category)
    : "Residential";

  const pictures = Array.isArray(data.pictures)
    ? data.pictures.filter(isImageUrl).slice(0, 60)
    : [];
  const thumbnail = isImageUrl(data.thumbnail) ? data.thumbnail : (pictures[0] ?? "");
  const status = data.status === "draft" ? "draft" : "published";

  if (status === "published" && !thumbnail) {
    return { ok: false, error: "Add a cover image before publishing." };
  }

  return {
    ok: true,
    input: {
      title,
      description,
      category,
      type: text(data.type, 100),
      size: text(data.size, 100),
      location: text(data.location, 255),
      year: text(data.year, 20),
      thumbnail,
      pictures,
      status,
      featured: Boolean(data.featured),
    },
  };
}
