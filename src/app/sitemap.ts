import type { MetadataRoute } from "next";
import { getPublicProjects } from "@/lib/projects";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { projects, isSample } = await getPublicProjects();
  const pages = ["", "/work", "/studio", "/gallery", "/contact"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "monthly" as const,
  }));
  // Placeholder projects are never advertised to search engines.
  const work = isSample
    ? []
    : projects.map((project) => ({
        url: `${site.url}/work/${project.id}`,
        lastModified: project.createdAt,
      }));
  return [...pages, ...work];
}
