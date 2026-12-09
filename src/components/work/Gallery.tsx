"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLenis } from "lenis/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ImageReveal } from "@/components/motion/Reveal";

/**
 * Project gallery. Pictures are shown in a masonry grid where every tile takes
 * its photo's own aspect ratio, so portrait and landscape shots sit together
 * without cropping. Tiles open in a lightbox.
 */

/**
 * One masonry tile, sized to the photo's real aspect ratio. The ratio is
 * measured once the image loads; until then a 3:2 placeholder reserves space.
 */
function GalleryImage({ src, alt }: { src: string; alt: string }) {
  const [ratio, setRatio] = useState(3 / 2);
  return (
    <ImageReveal className="w-full" style={{ aspectRatio: String(ratio) }}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        onLoad={(event) => {
          const img = event.currentTarget;
          if (img.naturalWidth && img.naturalHeight) {
            setRatio(img.naturalWidth / img.naturalHeight);
          }
        }}
        className="object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
      />
    </ImageReveal>
  );
}

export function Gallery({ pictures, title }: { pictures: string[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);

  if (pictures.length === 0) return null;

  return (
    <section className="gutter py-20 md:py-32" aria-label="Gallery">
      <div className="columns-1 gap-4 sm:columns-2 md:gap-6 lg:columns-3">
        {pictures.map((src, index) => (
          <button
            key={`${src}-${index}`}
            type="button"
            onClick={() => setOpen(index)}
            data-cursor="Open"
            aria-label={`Open image ${index + 1} of ${pictures.length}`}
            className="group mb-4 block w-full break-inside-avoid text-left md:mb-6"
          >
            <GalleryImage src={src} alt={`${title}, image ${index + 1}`} />
          </button>
        ))}
      </div>

      <AnimatePresence>
        {open !== null && (
          <Lightbox
            pictures={pictures}
            title={title}
            index={open}
            onChange={setOpen}
            onClose={() => setOpen(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

function Lightbox({
  pictures,
  title,
  index,
  onChange,
  onClose,
}: {
  pictures: string[];
  title: string;
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const lenis = useLenis();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [direction, setDirection] = useState(1);
  const many = pictures.length > 1;

  const go = useCallback(
    (step: number) => {
      setDirection(step);
      onChange((index + step + pictures.length) % pictures.length);
    },
    [index, onChange, pictures.length],
  );

  // Lock the page behind, and give focus back to the thumbnail on close.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = "";
      previous?.focus?.();
    };
  }, [lenis]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && many) go(1);
      if (event.key === "ArrowLeft" && many) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, many, onClose]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} gallery`}
      className="fixed inset-0 z-[70] flex flex-col bg-night text-chalk"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      <div className="gutter flex h-18 shrink-0 items-center justify-between">
        <p className="tabular-nums">
          {String(index + 1).padStart(2, "0")}
          <span className="text-chalk/45"> / {String(pictures.length).padStart(2, "0")}</span>
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="flex h-11 items-center gap-2 rounded-full border border-chalk/25 pr-3 pl-5 transition-colors duration-300 hover:bg-chalk hover:text-ink"
        >
          Close <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      <div className="relative min-h-0 flex-1" onClick={onClose}>
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={index}
            custom={direction}
            className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
            variants={{
              enter: (dir: number) => ({ opacity: 0, x: dir * 60 }),
              center: { opacity: 1, x: 0 },
              exit: (dir: number) => ({ opacity: 0, x: dir * -60 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            drag={many ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            onDragEnd={(_, info) => {
              if (info.offset.x < -70) go(1);
              else if (info.offset.x > 70) go(-1);
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={pictures[index]}
              alt={`${title}, image ${index + 1}`}
              fill
              sizes="100vw"
              draggable={false}
              className="pointer-events-none object-contain px-4 md:px-24"
            />
          </motion.div>
        </AnimatePresence>

        {many && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={(event) => {
                event.stopPropagation();
                go(-1);
              }}
              className="absolute top-1/2 left-4 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-chalk/25 transition-colors duration-300 hover:bg-chalk hover:text-ink md:flex"
            >
              <ChevronLeft size={20} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={(event) => {
                event.stopPropagation();
                go(1);
              }}
              className="absolute top-1/2 right-4 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-chalk/25 transition-colors duration-300 hover:bg-chalk hover:text-ink md:flex"
            >
              <ChevronRight size={20} strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>

      <div className="gutter flex h-16 shrink-0 items-center justify-between text-chalk/55">
        <p>{title}</p>
        {many && <p className="md:hidden">Swipe to browse</p>}
        {many && <p className="hidden md:block">Arrow keys to browse, Esc to close</p>}
      </div>
    </motion.div>
  );
}
