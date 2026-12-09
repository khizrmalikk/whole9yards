"use client";

import { useReduced } from "@/components/motion/useReduced";
import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { TransitionLink } from "@/components/motion/Transition";
import type { Project } from "@/types/project";

/** Closing block on a project page: the next project's cover opens up as you arrive. */
export function NextProject({ project }: { project: Project }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const inset = useTransform(scrollYProgress, [0.2, 1], [16, 0]);
  const clipPath = useTransform(
    inset,
    (value) => `inset(${value}% ${value * 1.4}% 0% ${value * 1.4}%)`,
  );
  const scale = useTransform(scrollYProgress, [0, 1], [1.25, 1]);

  return (
    <section ref={ref} className="relative">
      <TransitionLink
        href={`/work/${project.id}`}
        data-cursor="Next"
        className="group relative flex h-[90vh] items-end overflow-hidden text-chalk"
      >
        <motion.div
          className="absolute inset-0 bg-limewash"
          style={{ clipPath: reduced ? "none" : clipPath }}
        >
          <motion.div className="absolute inset-0" style={{ scale: reduced ? 1 : scale }}>
            {project.thumbnail && (
              <Image src={project.thumbnail} alt="" fill sizes="100vw" className="object-cover" />
            )}
          </motion.div>
          <div className="absolute inset-0 bg-night/35 transition-colors duration-700 group-hover:bg-night/20" />
        </motion.div>
        <div className="gutter relative w-full pb-12 md:pb-16">
          <p className="lead text-chalk/75">Next project</p>
          <h2 className="display-xl mt-3 max-w-[14ch]">{project.title}</h2>
        </div>
      </TransitionLink>
    </section>
  );
}
