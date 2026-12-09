"use client";

import { useReduced } from "@/components/motion/useReduced";
import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { Fade, RevealText } from "@/components/motion/Reveal";
import { useIntroDone } from "@/components/motion/Intro";
import { TransitionLink } from "@/components/motion/Transition";
import { ButtonLink } from "@/components/site/Button";

type HomeHeroProps = {
  image: string;
  caption: string;
  href: string;
};

/**
 * The opening. A headline on bare plaster, and beneath it a narrow window
 * onto a room. Scrolling opens the window until the room fills the screen.
 */
export function HomeHero({ image, caption, href }: HomeHeroProps) {
  const windowRef = useRef<HTMLDivElement>(null);
  const reduced = useReduced();
  const introDone = useIntroDone();
  const { scrollYProgress } = useScroll({
    target: windowRef,
    offset: ["start end", "end end"],
  });

  const side = useTransform(scrollYProgress, [0.12, 0.88], [34, 0], { clamp: true });
  const clipPath = useTransform(side, (value) => `inset(0% ${value}% 0% ${value}%)`);
  const scale = useTransform(scrollYProgress, [0.12, 1], [1.28, 1]);
  const captionOpacity = useTransform(scrollYProgress, [0.82, 0.95], [0, 1]);

  return (
    <>
      <section className="gutter pt-36 pb-14 md:pt-44 md:pb-20">
        <RevealText
          as="h1"
          immediate
          delay={0.1}
          text="Calm, collected interiors, taken the whole nine yards."
          className="display-xl max-w-[15ch]"
        />
        <div className="mt-10 flex flex-col gap-8 md:mt-14 md:flex-row md:items-end md:justify-between">
          <Fade immediate delay={0.55}>
            <p className="lead max-w-[34ch] text-smoke">
              A Dubai studio designing homes, holiday homes and workspaces across the UAE, from the
              first sketch to the final styling day.
            </p>
          </Fade>
          <Fade immediate delay={0.7}>
            <ButtonLink href="/work">See the work</ButtonLink>
          </Fade>
        </div>
      </section>

      <section ref={windowRef} className="relative h-[190vh]">
        <div className="sticky top-0 h-screen overflow-hidden">
          <motion.div
            className="absolute inset-0"
            style={{ clipPath: reduced ? "none" : clipPath }}
            initial={{ opacity: 0, y: 60 }}
            animate={introDone ? { opacity: 1, y: 0 } : undefined}
            transition={
              reduced ? { duration: 0 } : { duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.35 }
            }
          >
            <motion.div className="absolute inset-0" style={{ scale: reduced ? 1 : scale }}>
              <Image
                src={image}
                alt={caption}
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            </motion.div>
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-night/55 to-transparent" />
          </motion.div>

          <motion.div
            className="gutter absolute inset-x-0 bottom-8 flex items-end justify-between text-chalk"
            style={{ opacity: reduced ? 1 : captionOpacity }}
          >
            <TransitionLink href={href} className="link-line lead">
              {caption}
            </TransitionLink>
            <span className="note hidden text-chalk/70 sm:block">Keep scrolling</span>
          </motion.div>
        </div>
      </section>
    </>
  );
}
