"use client";

import { useReduced } from "@/components/motion/useReduced";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

type ParallaxProps = {
  children: React.ReactNode;
  className?: string;
  /** How far the content drifts, as a percentage of its own height. */
  amount?: number;
};

/** Drifts its content against the scroll, inside a fixed frame. */
export function Parallax({ children, className, amount = 8 }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${amount}%`, `${amount}%`]);

  return (
    <div ref={ref} className={cn("relative overflow-hidden", className)}>
      <motion.div
        className="absolute inset-x-0"
        style={{
          y: reduced ? 0 : y,
          top: `-${amount}%`,
          bottom: `-${amount}%`,
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
