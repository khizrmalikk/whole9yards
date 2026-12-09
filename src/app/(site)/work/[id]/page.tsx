import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Parallax } from "@/components/motion/Parallax";
import { Fade, ImageReveal, RevealText } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/Transition";
import { ButtonLink } from "@/components/site/Button";
import { Gallery } from "@/components/work/Gallery";
import { NextProject } from "@/components/work/NextProject";
import { isAuthenticated } from "@/lib/auth";
import { getProject, getPublicProjects } from "@/lib/projects";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = await getProject(id);
  if (!project || project.status === "draft") return { title: "Project" };
  const description = project.description.slice(0, 160);
  return {
    title: project.title,
    description,
    openGraph: {
      title: project.title,
      description,
      images: project.thumbnail ? [project.thumbnail] : undefined,
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  // Drafts are only visible to the signed-in studio, as a preview.
  const isDraft = project.status === "draft";
  if (isDraft && !(await isAuthenticated())) notFound();

  const { projects } = await getPublicProjects();
  const position = projects.findIndex((item) => item.id === project.id);
  const next = projects.length > 1 ? projects[(position + 1) % projects.length] : null;

  const cover = project.thumbnail || project.pictures[0] || "";
  // Don't repeat the cover as the first gallery image.
  const gallery = project.pictures.filter((src, index) => !(index === 0 && src === cover));

  const facts = [
    { label: "Category", value: project.category },
    { label: "Type", value: project.type },
    { label: "Size", value: project.size },
    { label: "Location", value: project.location },
    { label: "Completed", value: project.year },
  ].filter((fact) => fact.value);

  return (
    <article>
      {isDraft && (
        <p className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-lamp px-5 py-2.5 text-sm font-medium text-night shadow-lg">
          Draft preview. Only you can see this page.
        </p>
      )}

      <header className="gutter pt-32 md:pt-40">
        <Fade immediate delay={0.05}>
          <TransitionLink href="/work" className="link-line text-smoke">
            All work
          </TransitionLink>
        </Fade>
        <RevealText
          as="h1"
          immediate
          delay={0.15}
          text={project.title}
          className="display-xl mt-6 max-w-[16ch]"
        />
        <Fade immediate delay={0.5}>
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-ink/12 pt-6 sm:grid-cols-3 md:mt-14 lg:grid-cols-5">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="note text-smoke">{fact.label}</dt>
                <dd className="mt-1 text-lg">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </Fade>
      </header>

      {cover && (
        <div className="gutter mt-10 md:mt-14">
          <ImageReveal className="aspect-[16/10]" delay={0.3}>
            <Parallax className="h-full w-full" amount={7}>
              <Image
                src={cover}
                alt={project.title}
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            </Parallax>
          </ImageReveal>
        </div>
      )}

      <section className="gutter grid gap-8 pt-20 md:pt-32 lg:grid-cols-12">
        <h2 className="text-smoke lg:col-span-4">About the project</h2>
        <div className="lg:col-span-7">
          {project.description
            .split(/\n{2,}/)
            .filter(Boolean)
            .map((paragraph, index) => (
              <Fade key={index} delay={index * 0.08}>
                <p className={index === 0 ? "display-sm" : "lead mt-8 max-w-[58ch] text-smoke"}>
                  {paragraph}
                </p>
              </Fade>
            ))}
        </div>
      </section>

      <Gallery pictures={gallery} title={project.title} />

      <section className="gutter grid gap-8 border-t border-ink/12 py-20 md:py-28 lg:grid-cols-12 lg:items-end">
        <RevealText
          as="h2"
          text="Planning something similar?"
          className="display-lg lg:col-span-7"
        />
        <div className="flex flex-col items-start gap-7 lg:col-span-4 lg:col-start-9">
          <p className="max-w-[40ch] text-smoke">
            Share floor plans, Pinterest boards or simply your wish list. We will guide you through
            the next steps.
          </p>
          <ButtonLink href="/contact">Start a project</ButtonLink>
        </div>
      </section>

      {next && next.id !== project.id && <NextProject project={next} />}
    </article>
  );
}
