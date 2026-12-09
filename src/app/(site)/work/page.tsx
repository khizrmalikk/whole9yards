import type { Metadata } from "next";
import { Fade, RevealText } from "@/components/motion/Reveal";
import { WorkExplorer } from "@/components/work/WorkExplorer";
import { getPublicProjects } from "@/lib/projects";
import { CATEGORIES, type Category } from "@/types/project";

export const metadata: Metadata = {
  title: "Work",
  description:
    "Homes, holiday homes and workspaces designed by The Whole 9 Yards across Dubai and the UAE.",
};

export default async function WorkPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [{ projects }, { category }] = await Promise.all([getPublicProjects(), searchParams]);
  const initialFilter = (CATEGORIES as readonly string[]).includes(category ?? "")
    ? (category as Category)
    : "All";

  return (
    <>
      <header className="gutter pt-36 pb-10 md:pt-44 md:pb-16">
        <div className="flex items-start gap-4">
          <RevealText as="h1" immediate delay={0.1} text="Work" className="display-xl" />
          <Fade immediate delay={0.5}>
            <span className="lead mt-2 block text-smoke tabular-nums md:mt-5">
              {projects.length}
            </span>
          </Fade>
        </div>
        <Fade immediate delay={0.45} className="mt-8 md:mt-10">
          <p className="lead max-w-[38ch] text-smoke">
            Homes, holiday homes and workspaces across the UAE, each one designed, sourced and
            styled by the studio.
          </p>
        </Fade>
      </header>
      <WorkExplorer projects={projects} initialFilter={initialFilter} />
    </>
  );
}
