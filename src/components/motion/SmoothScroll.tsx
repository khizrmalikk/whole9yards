"use client";

import { useReduced } from "@/components/motion/useReduced";
import { ReactLenis } from "lenis/react";
import { MotionConfig } from "motion/react";

/**
 * Inertia scrolling for the public site, plus the site-wide motion policy:
 * visitors who prefer reduced motion get no smooth scroll and no travel
 * animations, only the end states.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reduced = useReduced();
  return (
    <MotionConfig reducedMotion="user">
      {reduced ? (
        children
      ) : (
        <ReactLenis root options={{ lerp: 0.11, wheelMultiplier: 1, anchors: true }}>
          {children}
        </ReactLenis>
      )}
    </MotionConfig>
  );
}
