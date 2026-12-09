import type { Metadata } from "next";
import { Fade, RevealText } from "@/components/motion/Reveal";
import { Gallery } from "@/components/work/Gallery";
import { getPublicGallery } from "@/lib/gallery";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "A closer look at the textures, details and finished interiors from The Whole 9 Yards.",
};

export default async function GalleryPage() {
  const images = await getPublicGallery();
  const pictures = images.map((image) => image.url);

  return (
    <>
      <header className="gutter pt-36 pb-10 md:pt-44 md:pb-16">
        <div className="flex items-start gap-4">
          <RevealText as="h1" immediate delay={0.1} text="Gallery" className="display-xl" />
          {pictures.length > 0 && (
            <Fade immediate delay={0.5}>
              <span className="lead mt-2 block text-smoke tabular-nums md:mt-5">
                {pictures.length}
              </span>
            </Fade>
          )}
        </div>
        <Fade immediate delay={0.45} className="mt-8 md:mt-10">
          <p className="lead max-w-[42ch] text-smoke">
            A closer look at the textures, details and finished spaces from across the studio&apos;s
            work.
          </p>
        </Fade>
      </header>

      {pictures.length > 0 ? (
        <Gallery pictures={pictures} title="Gallery" />
      ) : (
        <section className="gutter pb-32">
          <p className="text-smoke">Photographs are on their way. Check back soon.</p>
        </section>
      )}
    </>
  );
}
