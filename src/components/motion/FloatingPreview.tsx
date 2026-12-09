"use client";

import Image from "next/image";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect } from "react";

/**
 * A picture that trails the pointer while a list row is hovered. Pass every
 * row's image and the index of the hovered row (or null). Mouse only.
 */
export function FloatingPreview({
  images,
  active,
}: {
  images: { src: string; alt: string }[];
  active: number | null;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 150, damping: 20, mass: 0.6 });
  const springY = useSpring(y, { stiffness: 150, damping: 20, mass: 0.6 });

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [x, y]);

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-30 hidden [@media(hover:hover)_and_(pointer:fine)]:block"
      style={{ x: springX, y: springY }}
    >
      <motion.div
        className="relative aspect-[4/5] w-[21vw] max-w-[340px] -translate-y-1/2 translate-x-8 overflow-hidden bg-limewash shadow-[0_30px_80px_rgba(27,26,23,0.22)]"
        initial={false}
        animate={
          active === null
            ? { clipPath: "inset(50% 0% 50% 0%)", opacity: 0 }
            : { clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }
        }
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        {images.map((image, index) => (
          <motion.div
            key={`${image.src}-${index}`}
            className="absolute inset-0"
            initial={false}
            animate={{
              opacity: active === index ? 1 : 0,
              scale: active === index ? 1 : 1.12,
            }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            {image.src && (
              <Image src={image.src} alt="" fill sizes="340px" className="object-cover" />
            )}
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
