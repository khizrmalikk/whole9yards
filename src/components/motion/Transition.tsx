"use client";

import { useReduced } from "@/components/motion/useReduced";
import Link, { type LinkProps } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { useLenis } from "lenis/react";
import { LogoMark } from "@/components/site/Logo";

/**
 * Page transitions. Clicking a TransitionLink raises a limewash panel from
 * the bottom, swaps the route behind it, then lifts the panel away.
 */

type Phase = "idle" | "cover" | "reveal";

const TransitionContext = createContext<(href: string) => void>(() => {});

export const usePageTransition = () => useContext(TransitionContext);

const COVER_MS = 520;

export function TransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduced = useReduced();
  const lenis = useLenis();
  const [phase, setPhase] = useState<Phase>("idle");
  const pending = useRef<string | null>(null);

  const navigate = useCallback(
    (href: string) => {
      const targetPath = href.split(/[?#]/)[0];
      if (reduced || targetPath === pathname) {
        router.push(href);
        return;
      }
      if (pending.current) return;
      pending.current = href;
      setPhase("cover");
      setTimeout(() => router.push(href), COVER_MS);
      // Safety net: never leave the panel up if navigation stalls.
      setTimeout(() => {
        if (pending.current === href) {
          pending.current = null;
          setPhase("idle");
        }
      }, 6000);
    },
    [pathname, reduced, router],
  );

  // The new route has rendered: lift the panel.
  useEffect(() => {
    if (!pending.current) return;
    pending.current = null;
    // Start the new page at the top, without the smooth scroller easing there.
    lenis?.scrollTo(0, { immediate: true, force: true });
    setPhase("reveal");
    const timer = setTimeout(() => setPhase("idle"), 900);
    return () => clearTimeout(timer);
  }, [pathname]);

  return (
    <TransitionContext.Provider value={navigate}>
      {children}
      <motion.div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center bg-limewash text-ink"
        initial={false}
        animate={phase}
        variants={{
          idle: { y: "100%", transition: { duration: 0 } },
          cover: { y: "0%", transition: { duration: COVER_MS / 1000, ease: [0.76, 0, 0.24, 1] } },
          reveal: {
            y: "-100%",
            transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1], delay: 0.05 },
          },
        }}
        style={{ pointerEvents: phase === "idle" ? "none" : "auto" }}
      >
        <LogoMark className="h-10 w-auto opacity-80" />
      </motion.div>
    </TransitionContext.Provider>
  );
}

type TransitionLinkProps = Omit<LinkProps, "href"> &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string };

/** A next/link that plays the page transition for internal routes. */
export function TransitionLink({ href, onClick, children, ...props }: TransitionLinkProps) {
  const navigate = usePageTransition();
  return (
    <Link
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0 ||
          !href.startsWith("/")
        ) {
          return;
        }
        event.preventDefault();
        navigate(href);
      }}
      {...props}
    >
      {children}
    </Link>
  );
}
