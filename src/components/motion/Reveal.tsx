"use client";

import { useReduced } from "@/components/motion/useReduced";
import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { useIntroDone } from "@/components/motion/Intro";

const EXPO = [0.16, 1, 0.3, 1] as const;
// For visitors who prefer reduced motion: same start and end states, no travel.
// (The initial state must match the server render, so it is never skipped.)
const INSTANT = { duration: 0 } as const;

type RevealTextProps = {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span" | "div";
  className?: string;
  /** Seconds before the first word moves. */
  delay?: number;
  /** Seconds between words. */
  stagger?: number;
  /** Animate on mount (after the intro) rather than when scrolled into view. */
  immediate?: boolean;
};

/**
 * Headline reveal: each word rises out of its own mask. Because words are
 * masked individually it wraps naturally at any width.
 */
export function RevealText({
  text,
  as = "p",
  className,
  delay = 0,
  stagger = 0.045,
  immediate = false,
}: RevealTextProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
  const introDone = useIntroDone();
  const reduced = useReduced();
  const show = introDone && (immediate || inView);
  const Tag = motion[as] as typeof motion.p;
  const words = text.split(" ");

  return (
    <Tag ref={ref as React.Ref<HTMLParagraphElement>} className={className} aria-label={text}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          aria-hidden
          // Padding keeps descenders from being clipped by the mask.
          className="-mb-[0.14em] inline-block overflow-hidden pb-[0.14em] align-bottom"
        >
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: "115%" }}
            animate={show ? { y: "0%" } : undefined}
            transition={
              reduced ? INSTANT : { duration: 1.05, ease: EXPO, delay: delay + index * stagger }
            }
          >
            {word}
            {index < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

type FadeProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
  y?: number;
};

/** Quiet fade for supporting copy. */
export function Fade({ children, className, delay = 0, immediate = false, y = 18 }: FadeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const introDone = useIntroDone();
  const reduced = useReduced();
  const show = introDone && (immediate || inView);

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y }}
      animate={show ? { opacity: 1, y: 0 } : undefined}
      transition={reduced ? INSTANT : { duration: 0.9, ease: EXPO, delay }}
    >
      {children}
    </motion.div>
  );
}

type ImageRevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** Which edge the image unrolls from. */
  from?: "bottom" | "left";
  /** Inline style on the frame, e.g. a dynamic aspect ratio and max width. */
  style?: React.CSSProperties;
};

/**
 * Image reveal: the frame opens like a blind while the picture inside
 * settles from a slight zoom. Wrap a next/image with `fill`.
 */
export function ImageReveal({
  children,
  className,
  delay = 0,
  from = "bottom",
  style,
}: ImageRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  const introDone = useIntroDone();
  const reduced = useReduced();
  const show = introDone && inView;
  const closed = from === "bottom" ? "inset(100% 0% 0% 0%)" : "inset(0% 100% 0% 0%)";

  return (
    <motion.div
      ref={ref}
      className={cn("relative overflow-hidden bg-limewash", className)}
      style={style}
      initial={{ clipPath: closed }}
      animate={show ? { clipPath: "inset(0% 0% 0% 0%)" } : undefined}
      transition={reduced ? INSTANT : { duration: 1.3, ease: [0.76, 0, 0.24, 1], delay }}
    >
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.25 }}
        animate={show ? { scale: 1 } : undefined}
        transition={reduced ? INSTANT : { duration: 1.7, ease: EXPO, delay }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
