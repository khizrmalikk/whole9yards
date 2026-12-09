"use client";

import { useReduced } from "@/components/motion/useReduced";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Magnetic } from "@/components/motion/Magnetic";
import { RevealText } from "@/components/motion/Reveal";
import { TransitionLink } from "@/components/motion/Transition";
import { ButtonLink } from "@/components/site/Button";
import { Wordmark } from "@/components/site/Logo";
import { navLinks, site } from "@/lib/site";

export function Footer() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReduced();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // The wordmark rises into place as the footer arrives.
  const wordmarkY = useTransform(scrollYProgress, [0.35, 1], ["45%", "0%"]);

  return (
    <footer ref={ref} className="relative overflow-hidden bg-night text-chalk">
      <div className="gutter pt-28 pb-10 md:pt-40">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <RevealText
              as="h2"
              text="Ready for a thoughtful redesign?"
              className="display-lg max-w-[14ch]"
            />
          </div>
          <div className="flex flex-col items-start gap-8 lg:col-span-4">
            <p className="max-w-[34ch] text-chalk/65">
              We take on a limited number of projects each quarter, so every client gets a tailored
              experience from concept to install.
            </p>
            <Magnetic>
              <ButtonLink href="/contact" variant="light">
                Start a project
              </ButtonLink>
            </Magnetic>
          </div>
        </div>

        <div className="mt-24 grid gap-10 border-t border-chalk/12 pt-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="flex flex-col items-start gap-1.5 lg:col-span-5">
            <p className="note mb-2 text-chalk/45">Say hello</p>
            <a href={`mailto:${site.email}`} className="link-line lead">
              {site.email}
            </a>
            <a href={site.phoneHref} className="link-line lead">
              {site.phone}
            </a>
          </div>
          <div className="flex flex-col items-start gap-1.5 lg:col-span-3">
            <p className="note mb-2 text-chalk/45">Pages</p>
            {navLinks.map((link) => (
              <TransitionLink key={link.href} href={link.href} className="link-line">
                {link.label}
              </TransitionLink>
            ))}
          </div>
          <div className="flex flex-col items-start gap-1.5 lg:col-span-2">
            <p className="note mb-2 text-chalk/45">Follow</p>
            <a href={site.instagram} target="_blank" rel="noreferrer" className="link-line">
              Instagram
            </a>
          </div>
          <div className="flex flex-col items-start gap-1.5 lg:col-span-2">
            <p className="note mb-2 text-chalk/45">Studio</p>
            <p>{site.location}</p>
            <p className="text-chalk/65">Founded by {site.founder}</p>
          </div>
        </div>

        <div className="mt-20 overflow-hidden md:mt-28">
          <motion.div style={{ y: reduced ? 0 : wordmarkY }}>
            <Wordmark className="h-auto w-full" />
          </motion.div>
        </div>

        <div className="note mt-8 flex flex-col gap-3 text-chalk/45 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.name}
          </p>
          <p className="hidden lg:block">9.0 yd. That is the whole nine.</p>
          <a href="/portfolio-manager" className="link-line">
            Studio login
          </a>
        </div>
      </div>
    </footer>
  );
}
