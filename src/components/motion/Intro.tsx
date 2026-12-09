"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LogoMark } from "@/components/site/Logo";

/**
 * First-visit curtain. Counts one to nine (yards), lands on the W9Y
 * monogram, then lifts. Shown once per browser session.
 */

const IntroContext = createContext(true);

/** True once the intro has lifted (or was skipped). Entrance animations wait for this. */
export const useIntroDone = () => useContext(IntroContext);

const SESSION_KEY = "w9y-intro-seen";
const COUNT_MS = 95;

export function IntroProvider({ children }: { children: React.ReactNode }) {
  // "pending" on the server and first paint, so returning visitors never see a flash.
  const [phase, setPhase] = useState<"pending" | "counting" | "mark" | "done">("pending");
  const [count, setCount] = useState(1);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* private mode: just play it */
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase(seen || reduced ? "done" : "counting");
  }, []);

  useEffect(() => {
    if (phase !== "counting") return;
    if (count >= 9) {
      const timer = setTimeout(() => setPhase("mark"), 260);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => setCount((c) => c + 1), COUNT_MS);
    return () => clearTimeout(timer);
  }, [phase, count]);

  useEffect(() => {
    if (phase !== "mark") return;
    const timer = setTimeout(() => setPhase("done"), 950);
    return () => clearTimeout(timer);
  }, [phase]);

  const showing = phase === "counting" || phase === "mark";

  return (
    <IntroContext.Provider value={phase === "done"}>
      {children}
      <AnimatePresence>
        {showing && (
          <motion.div
            key="intro"
            aria-hidden
            className="fixed inset-0 z-[100] flex items-center justify-center bg-chalk text-ink"
            exit={{ y: "-100%" }}
            transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
          >
            <AnimatePresence mode="wait">
              {phase === "counting" ? (
                <motion.div
                  key="count"
                  className="flex items-baseline gap-3"
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.22 }}
                >
                  <span className="w-[1.1ch] text-right text-[22vw] leading-none font-thin tracking-[-0.06em] tabular-nums md:text-[11rem]">
                    {count}
                  </span>
                  <span className="text-lg text-smoke md:text-2xl">
                    {count === 1 ? "yard" : "yards"}
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key="mark"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <LogoMark className="h-16 w-auto md:h-24" />
                </motion.div>
              )}
            </AnimatePresence>
            <div className="gutter absolute inset-x-0 bottom-8 flex justify-between text-sm text-smoke">
              <span>The Whole 9 Yards</span>
              <span>Interior design, Dubai</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </IntroContext.Provider>
  );
}
