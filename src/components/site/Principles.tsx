import { Fade, RevealText } from "@/components/motion/Reveal";
import { principles } from "@/lib/site";

/** The studio's four commitments. */
export function Principles() {
  return (
    <section className="gutter py-28 md:py-44">
      <RevealText
        as="h2"
        text="Design that feels honest, crafted and deeply considered."
        className="display-lg max-w-[18ch]"
      />
      <div className="mt-16 grid gap-x-14 md:mt-24 md:grid-cols-2">
        {principles.map((principle, index) => (
          <Fade
            key={principle.title}
            delay={(index % 2) * 0.12}
            className="border-t border-ink/12 py-11"
          >
            <h3 className="display-md">{principle.title}</h3>
            <p className="mt-5 max-w-[44ch] text-smoke">{principle.description}</p>
          </Fade>
        ))}
      </div>
    </section>
  );
}
