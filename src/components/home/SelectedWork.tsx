"use client";

import { useReduced } from "@/components/motion/useReduced";
import Image from "next/image";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { TransitionLink } from "@/components/motion/Transition";
import { ButtonLink } from "@/components/site/Button";
import type { Project } from "@/types/project";
import { cn } from "@/lib/utils";

/**
 * Selected work as a walk-through: on desktop the page pins and the
 * projects travel sideways as you scroll. On phones it is a swipeable row.
 */
export function SelectedWork({ projects, total }: { projects: Project[]; total: number }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reduced = useReduced();
  const [distance, setDistance] = useState(0);

  // How far the track must travel so its last card ends at the right edge.
  useEffect(() => {
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      const pinned = window.matchMedia("(min-width: 768px)").matches && !reduced;
      setDistance(pinned ? Math.max(track.scrollWidth - window.innerWidth, 0) : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (trackRef.current) observer.observe(trackRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [reduced, projects.length]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  const pinned = distance > 0;

  return (
    <section
      ref={sectionRef}
      className="relative"
      // Taller section = slower horizontal travel.
      style={pinned ? { height: `calc(100vh + ${distance}px)` } : undefined}
    >
      <div
        className={cn(
          "flex flex-col justify-center py-20 md:py-0",
          pinned && "sticky top-0 h-screen overflow-hidden",
        )}
      >
        <div
          className={cn(
            "no-scrollbar flex",
            !pinned &&
              "snap-x snap-mandatory [scroll-padding-inline:clamp(1.25rem,4vw,4rem)] overflow-x-auto",
          )}
        >
          <motion.div
            ref={trackRef}
            className="gutter flex w-max items-center gap-[5vw] md:gap-[4.5vw]"
            style={{ x: pinned ? x : 0 }}
          >
            <div className="w-[78vw] shrink-0 snap-start md:w-[30vw]">
              <h2 className="display-lg">Selected work</h2>
              <p className="lead mt-6 max-w-[26ch] text-smoke">
                A few recent spaces. Each one started with a conversation about how its owner wanted
                to live or work.
              </p>
            </div>

            {projects.map((project, index) => {
              const tall = index % 2 === 1;
              return (
                <TransitionLink
                  key={project.id}
                  href={`/work/${project.id}`}
                  data-cursor="View"
                  className={cn(
                    "group block shrink-0 snap-start",
                    tall ? "w-[64vw] md:mt-[9vh] md:w-[24vw]" : "w-[78vw] md:-mt-[5vh] md:w-[40vw]",
                  )}
                >
                  <div
                    className={cn(
                      "relative overflow-hidden bg-limewash",
                      tall ? "aspect-[4/5]" : "aspect-[4/3]",
                    )}
                  >
                    {project.thumbnail && (
                      <Image
                        src={project.thumbnail}
                        alt={project.title}
                        fill
                        sizes="(max-width: 768px) 78vw, 40vw"
                        className="object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                      />
                    )}
                  </div>
                  <div className="mt-4 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between md:gap-6">
                    <h3 className="text-xl tracking-[-0.015em] md:text-2xl">{project.title}</h3>
                    <p className="note shrink-0 text-smoke">
                      {[project.category, project.location].filter(Boolean).join(", ")}
                    </p>
                  </div>
                </TransitionLink>
              );
            })}

            <div className="flex w-[70vw] shrink-0 snap-start flex-col items-start gap-6 pr-[6vw] md:w-[26vw]">
              <p className="display-md max-w-[11ch]">
                {total > projects.length
                  ? `And ${total - projects.length} more in the archive.`
                  : "See every project in full."}
              </p>
              <ButtonLink href="/work" variant="outline">
                All projects
              </ButtonLink>
            </div>
          </motion.div>
        </div>

        {pinned && (
          <div className="gutter absolute inset-x-0 bottom-9">
            <div className="h-px w-full bg-ink/12">
              <motion.div className="h-px origin-left bg-ink" style={{ scaleX: progress }} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
