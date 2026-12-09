import type { Metadata } from "next";
import Image from "next/image";
import { Parallax } from "@/components/motion/Parallax";
import { Fade, ImageReveal, RevealText } from "@/components/motion/Reveal";
import { ScrollWords } from "@/components/motion/ScrollWords";
import { Numbers } from "@/components/site/Numbers";
import { approach, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Studio",
  description:
    "The Whole 9 Yards is a small Dubai interior design studio founded by Sana Malik. Understated interiors with soul, crafted with rigour.",
};

export default function StudioPage() {
  return (
    <>
      <header className="gutter pt-36 md:pt-44">
        <RevealText
          as="h1"
          immediate
          delay={0.1}
          text="Understated interiors with soul, crafted with rigour."
          className="display-xl max-w-[16ch]"
        />
      </header>

      <section className="gutter mt-14 grid gap-[3vw] md:mt-24 md:grid-cols-12">
        <ImageReveal className="aspect-[4/5] md:col-span-5" delay={0.35}>
          <Parallax className="h-full w-full" amount={6}>
            <Image
              src="/bgs/UC_06048.JPG"
              alt="Shelving styled with ceramics, carved timber and plants"
              fill
              priority
              sizes="(max-width: 768px) 100vw, 42vw"
              className="object-cover"
            />
          </Parallax>
        </ImageReveal>
        <div className="md:col-span-6 md:col-start-7 md:pt-[14vw]">
          <ImageReveal className="aspect-[3/2]" delay={0.5}>
            <Parallax className="h-full w-full" amount={6}>
              <Image
                src="/bgs/UC_06123.JPG"
                alt="Timber pendant lights washing a dark plaster wall"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </Parallax>
          </ImageReveal>
          <Fade className="mt-10 md:mt-14">
            <p className="max-w-[46ch] text-smoke">
              Inspired by wabi-sabi, we balance imperfect textures with tailored detailing, so every
              space is livable, tactile and deeply personal.
            </p>
          </Fade>
        </div>
      </section>

      <section className="gutter py-28 md:py-48">
        <div className="grid lg:grid-cols-12">
          <ScrollWords
            className="display-md lg:col-span-10 lg:col-start-2"
            text="The Whole 9 Yards designs homes, hospitality concepts and rentals that feel collected over time. We listen intently, study how you live, and translate that into calm, refined rooms."
          />
        </div>
      </section>

      <section className="gutter pb-10">
        <RevealText as="h2" text="How we work" className="display-lg" />
        <ul className="mt-14 border-t border-ink/12 md:mt-20">
          {approach.map((item) => (
            <li
              key={item.title}
              className="grid gap-4 border-b border-ink/12 py-9 md:grid-cols-12 md:gap-6 md:py-14"
            >
              <RevealText as="h3" text={item.title} className="display-md md:col-span-6" />
              <Fade className="md:col-span-5 md:col-start-8" delay={0.1}>
                <p className="lead text-smoke">{item.description}</p>
              </Fade>
            </li>
          ))}
        </ul>
      </section>

      <Numbers />

      <section className="gutter grid gap-10 border-t border-ink/12 py-24 md:grid-cols-12 md:py-36">
        <p className="text-smoke md:col-span-4">Founder</p>
        <div className="md:col-span-8">
          <RevealText as="h2" text={site.founder} className="display-lg" />
          <Fade className="mt-8">
            <p className="lead max-w-[44ch] text-smoke">
              Sana founded The Whole 9 Yards in Dubai and leads every project personally. The studio
              stays small by choice, so the person you meet at the first conversation is the person
              styling the shelves on the last day.
            </p>
          </Fade>
        </div>
      </section>
    </>
  );
}
