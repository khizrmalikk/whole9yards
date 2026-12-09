"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { FloatingPreview } from "@/components/motion/FloatingPreview";
import { ImageReveal } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/Transition";
import { CATEGORIES, type Category, type Project } from "@/types/project";
import { cn } from "@/lib/utils";

type Filter = "All" | Category;
type View = "grid" | "list";

const categoryLabel: Record<Filter, string> = {
  All: "All",
  Residential: "Homes",
  "Holiday Homes": "Holiday homes",
  Commercial: "Workspaces",
};

// Editorial rhythm for the grid: wide, narrow-and-dropped, narrow, wide-and-dropped.
const gridPattern = [
  { span: "md:col-span-7", aspect: "aspect-[4/3]", offset: "" },
  { span: "md:col-span-5", aspect: "aspect-[4/5]", offset: "md:mt-32" },
  { span: "md:col-span-5", aspect: "aspect-[4/5]", offset: "" },
  { span: "md:col-span-7", aspect: "aspect-[4/3]", offset: "md:mt-32" },
];

export function WorkExplorer({
  projects,
  initialFilter,
}: {
  projects: Project[];
  initialFilter: Filter;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [view, setView] = useState<View>("grid");
  const [hovered, setHovered] = useState<number | null>(null);

  const filters = useMemo(() => {
    const present = CATEGORIES.filter((category) =>
      projects.some((project) => project.category === category),
    );
    return ["All", ...present] as Filter[];
  }, [projects]);

  const visible = useMemo(
    () => (filter === "All" ? projects : projects.filter((p) => p.category === filter)),
    [projects, filter],
  );

  const choose = (next: Filter) => {
    setFilter(next);
    setHovered(null);
    // Keep the address bar shareable without re-running the page.
    const query = next === "All" ? "" : `?category=${encodeURIComponent(next)}`;
    router.replace(`/work${query}`, { scroll: false });
  };

  return (
    <div className="gutter pb-28 md:pb-44">
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-ink/12 pt-5">
        <div role="group" aria-label="Filter projects" className="flex flex-wrap gap-2">
          {filters.map((item) => {
            const count =
              item === "All" ? projects.length : projects.filter((p) => p.category === item).length;
            const active = filter === item;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => choose(item)}
                className={cn(
                  "relative rounded-full px-4.5 py-2 text-[0.95rem] transition-colors duration-300",
                  active ? "text-chalk" : "text-ink hover:text-walnut",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="filter-pill"
                    className="absolute inset-0 rounded-full bg-ink"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <span className="relative">
                  {categoryLabel[item]}
                  <sup className="ml-1 text-[0.65em] tabular-nums opacity-60">{count}</sup>
                </span>
              </button>
            );
          })}
        </div>

        <div role="group" aria-label="Layout" className="flex gap-5 text-[0.95rem]">
          {(["grid", "list"] as View[]).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={view === item}
              onClick={() => setView(item)}
              className={cn(
                "border-b py-1 capitalize transition-colors duration-300",
                view === item
                  ? "border-ink text-ink"
                  : "border-transparent text-smoke hover:text-ink",
              )}
            >
              {item === "grid" ? "Images" : "Index"}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${view}-${filter}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-10 md:mt-16"
        >
          {visible.length === 0 ? (
            <p className="lead py-24 text-smoke">
              Nothing in this category yet. New projects are added as they are photographed.
            </p>
          ) : view === "grid" ? (
            <div className="grid gap-x-[4vw] gap-y-16 md:grid-cols-12 md:gap-y-28">
              {visible.map((project, index) => {
                const layout = gridPattern[index % gridPattern.length];
                return (
                  <TransitionLink
                    key={project.id}
                    href={`/work/${project.id}`}
                    data-cursor="View"
                    className={cn("group block", layout.span, layout.offset)}
                  >
                    <ImageReveal className={layout.aspect} delay={(index % 2) * 0.12}>
                      {project.thumbnail && (
                        <Image
                          src={project.thumbnail}
                          alt={project.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 58vw"
                          className="object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                        />
                      )}
                    </ImageReveal>
                    <div className="mt-5 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                      <h2 className="text-2xl tracking-[-0.02em] md:text-[1.75rem]">
                        {project.title}
                      </h2>
                      <p className="note shrink-0 text-smoke sm:text-right">
                        {[categoryLabel[project.category], project.location]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>
                  </TransitionLink>
                );
              })}
            </div>
          ) : (
            <>
              <ul className="border-t border-ink/12" onPointerLeave={() => setHovered(null)}>
                {visible.map((project, index) => (
                  <li key={project.id} className="border-b border-ink/12">
                    <TransitionLink
                      href={`/work/${project.id}`}
                      onPointerEnter={() => setHovered(index)}
                      onFocus={() => setHovered(index)}
                      onBlur={() => setHovered(null)}
                      className={cn(
                        "grid grid-cols-12 items-baseline gap-x-6 gap-y-1 py-6 transition-[opacity,padding] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:py-8 md:hover:pl-5",
                        hovered !== null && hovered !== index && "opacity-35",
                      )}
                    >
                      <h2 className="display-md col-span-12 md:col-span-6">{project.title}</h2>
                      <p className="col-span-6 text-smoke md:col-span-2">
                        {categoryLabel[project.category]}
                      </p>
                      <p className="col-span-6 text-smoke md:col-span-3">{project.location}</p>
                      <p className="col-span-12 text-smoke tabular-nums md:col-span-1 md:text-right">
                        {project.year || project.size}
                      </p>
                    </TransitionLink>
                  </li>
                ))}
              </ul>
              <FloatingPreview
                active={hovered}
                images={visible.map((project) => ({ src: project.thumbnail, alt: project.title }))}
              />
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
