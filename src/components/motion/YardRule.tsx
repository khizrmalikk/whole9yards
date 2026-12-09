"use client";

import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { useRef } from "react";

/**
 * The studio's name, made literal: a measuring rule on the edge of the
 * page. Scroll from top to bottom and you have gone the whole nine yards.
 * Long ticks are yards, short ticks are feet. Desktop only, decorative.
 */
export function YardRule() {
  const { scrollYProgress } = useScroll();
  const top = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const readout = useRef<HTMLSpanElement>(null);

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    if (readout.current) {
      readout.current.textContent = `${(Math.min(Math.max(progress, 0), 1) * 9).toFixed(1)} yd`;
    }
  });

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed top-1/2 right-3 z-40 hidden h-[44vh] w-16 -translate-y-1/2 text-white mix-blend-difference lg:block"
    >
      {Array.from({ length: 28 }, (_, foot) => {
        const isYard = foot % 3 === 0;
        return (
          <span
            key={foot}
            className="absolute right-0 block h-px bg-current"
            style={{
              top: `${(foot / 27) * 100}%`,
              width: isYard ? 10 : 5,
              opacity: isYard ? 0.55 : 0.28,
            }}
          />
        );
      })}
      <motion.div
        className="absolute right-0 flex -translate-y-1/2 items-center gap-2"
        style={{ top }}
      >
        <span ref={readout} className="text-[11px] whitespace-nowrap tabular-nums opacity-80">
          0.0 yd
        </span>
        <span className="block h-px w-4 bg-current" />
      </motion.div>
    </div>
  );
}
