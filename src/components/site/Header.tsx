"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLenis } from "lenis/react";
import { TransitionLink } from "@/components/motion/Transition";
import { LogoMark } from "@/components/site/Logo";
import { navLinks, site } from "@/lib/site";
import { cn } from "@/lib/utils";

const EXPO = [0.16, 1, 0.3, 1] as const;

export function Header() {
  const pathname = usePathname();
  const lenis = useLenis();
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Hide while reading down the page, return as soon as the visitor scrolls up.
  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = scrollY.getPrevious() ?? 0;
    setScrolled(latest > 24);
    if (menuOpen) return;
    if (latest > previous && latest > 160) setHidden(true);
    else if (latest < previous) setHidden(false);
  });

  useEffect(() => {
    setMenuOpen(false);
    setHidden(false);
  }, [pathname]);

  useEffect(() => {
    if (menuOpen) lenis?.stop();
    else lenis?.start();
    document.documentElement.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [menuOpen, lenis]);

  return (
    <>
      <motion.header
        className={cn(
          "gutter fixed inset-x-0 top-0 z-50 flex h-18 items-center justify-between transition-colors duration-500",
          scrolled && !menuOpen
            ? "border-b border-ink/8 bg-chalk/85 backdrop-blur-md"
            : "border-b border-transparent",
          menuOpen ? "text-chalk" : "text-ink",
        )}
        animate={{ y: hidden ? "-100%" : "0%" }}
        transition={{ duration: 0.6, ease: EXPO }}
      >
        <TransitionLink href="/" aria-label={`${site.name}, home`} className="relative z-10 block">
          <LogoMark className="h-7 w-auto" />
        </TransitionLink>

        <nav aria-label="Main" className="hidden items-center gap-9 md:flex">
          {navLinks.slice(0, 3).map((link) => {
            const active = pathname.startsWith(link.href);
            return (
              <TransitionLink
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className="group relative py-2 text-[0.95rem]"
              >
                {link.label}
                <span
                  className={cn(
                    "absolute -bottom-0.5 left-0 h-px w-full origin-left bg-current transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                  )}
                />
              </TransitionLink>
            );
          })}
          <TransitionLink
            href="/contact"
            className="rounded-full bg-ink px-5 py-2.5 text-[0.9rem] font-medium text-chalk transition-colors duration-300 hover:bg-walnut"
          >
            Start a project
          </TransitionLink>
        </nav>

        <button
          type="button"
          className="relative z-10 -mr-2 flex h-11 items-center gap-3 px-2 text-[0.95rem] md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span>{menuOpen ? "Close" : "Menu"}</span>
          <span className="relative block h-3 w-6" aria-hidden>
            <span
              className={cn(
                "absolute left-0 h-px w-6 bg-current transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                menuOpen ? "top-1/2 rotate-45" : "top-0",
              )}
            />
            <span
              className={cn(
                "absolute left-0 h-px w-6 bg-current transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                menuOpen ? "top-1/2 -rotate-45" : "bottom-0",
              )}
            />
          </span>
        </button>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            className="gutter fixed inset-0 z-40 flex flex-col justify-between bg-night pt-28 pb-8 text-chalk md:hidden"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1] }}
          >
            <nav aria-label="Mobile" className="flex flex-col">
              {[{ label: "Home", href: "/" }, ...navLinks].map((link, index) => (
                <div key={link.href} className="overflow-hidden border-b border-chalk/12">
                  <motion.div
                    initial={{ y: "110%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "110%" }}
                    transition={{ duration: 0.8, ease: EXPO, delay: 0.15 + index * 0.06 }}
                  >
                    <TransitionLink
                      href={link.href}
                      className="block py-4 text-[13vw] leading-none font-light tracking-[-0.04em]"
                    >
                      {link.label}
                    </TransitionLink>
                  </motion.div>
                </div>
              ))}
            </nav>
            <motion.div
              className="flex flex-col gap-1 text-chalk/70"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ delay: 0.45, duration: 0.5 }}
            >
              <a href={`mailto:${site.email}`} className="text-lg text-chalk">
                {site.email}
              </a>
              <a href={site.phoneHref}>{site.phone}</a>
              <a href={site.instagram} target="_blank" rel="noreferrer">
                Instagram
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
