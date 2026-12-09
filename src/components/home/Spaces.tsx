"use client";

import Image from "next/image";
import { useState } from "react";
import { FloatingPreview } from "@/components/motion/FloatingPreview";
import { Fade, RevealText } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/Transition";
import type { Category } from "@/types/project";

export type SpaceRow = {
  category: Category;
  name: string;
  line: string;
  description: string;
  image: string;
  count: number;
};

/** The three kinds of space the studio designs. Each row links to that slice of the work. */
export function Spaces({ rows }: { rows: SpaceRow[] }) {
  const [active, setActive] = useState<number | null>(null);

  return (
    <section className="gutter py-28 md:py-44">
      <div className="grid gap-8 lg:grid-cols-12">
        <RevealText as="h2" text="Three kinds of space" className="display-md lg:col-span-5" />
        <Fade className="lg:col-span-5 lg:col-start-8">
          <p className="max-w-[46ch] text-smoke">
            Whatever the brief, the approach is the same: listen closely, plan carefully, and finish
            every last detail.
          </p>
        </Fade>
      </div>

      <ul className="mt-14 border-t border-ink/12 md:mt-20" onPointerLeave={() => setActive(null)}>
        {rows.map((row, index) => (
          <li key={row.category} className="border-b border-ink/12">
            <TransitionLink
              href={`/work?category=${encodeURIComponent(row.category)}`}
              className="group grid grid-cols-12 items-center gap-x-6 gap-y-4 py-7 transition-[padding] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] md:py-10 md:hover:pl-6"
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            >
              <h3 className="display-lg col-span-12 transition-colors duration-500 group-hover:text-walnut md:col-span-6">
                {row.name}
              </h3>
              {/* Touch devices have no hover preview, so show the image inline. */}
              <div className="relative col-span-4 aspect-[4/5] overflow-hidden bg-limewash [@media(hover:hover)_and_(pointer:fine)]:hidden">
                <Image src={row.image} alt="" fill sizes="33vw" className="object-cover" />
              </div>
              <div className="col-span-8 md:col-span-4 [@media(hover:hover)_and_(pointer:fine)]:col-span-10 md:[@media(hover:hover)_and_(pointer:fine)]:col-span-4">
                <p className="font-medium">{row.line}</p>
                <p className="mt-1.5 max-w-[40ch] text-smoke">{row.description}</p>
              </div>
              <div className="col-span-12 flex items-center md:col-span-2 md:justify-end">
                <span className="note text-smoke tabular-nums">
                  {row.count > 0
                    ? `${row.count} ${row.count === 1 ? "project" : "projects"}`
                    : "Coming soon"}
                </span>
              </div>
            </TransitionLink>
          </li>
        ))}
      </ul>

      <FloatingPreview
        active={active}
        images={rows.map((row) => ({ src: row.image, alt: row.name }))}
      />
    </section>
  );
}
