import { HomeHero } from "@/components/home/HomeHero";
import { SelectedWork } from "@/components/home/SelectedWork";
import { Spaces } from "@/components/home/Spaces";
import { Statement } from "@/components/home/Statement";
import { Numbers } from "@/components/site/Numbers";
import { Principles } from "@/components/site/Principles";
import { getPublicProjects } from "@/lib/projects";
import { spaces } from "@/lib/site";

export const revalidate = 300;

export default async function HomePage() {
  const { projects } = await getPublicProjects();

  // Featured projects lead. If none are marked, show the first few.
  const featured = projects.filter((project) => project.featured);
  const selected = (featured.length > 0 ? featured : projects).slice(0, 6);
  const lead = selected.find((project) => project.thumbnail) ?? null;

  const spaceRows = spaces.map((space) => {
    const inCategory = projects.filter((project) => project.category === space.category);
    return {
      category: space.category,
      name: space.name,
      line: space.line,
      description: space.description,
      count: inCategory.length,
      image: inCategory.find((project) => project.thumbnail)?.thumbnail ?? space.fallbackImage,
    };
  });

  return (
    <>
      <HomeHero
        image={lead?.thumbnail ?? "/bgs/UC_05990.JPG"}
        caption={lead ? [lead.title, lead.location].filter(Boolean).join(", ") : "Recent work"}
        href={lead ? `/work/${lead.id}` : "/work"}
      />
      <Statement />
      <SelectedWork projects={selected} total={projects.length} />
      <Spaces rows={spaceRows} />
      <Principles />
      <Numbers />
    </>
  );
}
