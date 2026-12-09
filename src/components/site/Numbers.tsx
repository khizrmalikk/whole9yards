import { Counter } from "@/components/motion/Counter";
import { Fade } from "@/components/motion/Reveal";
import { metrics } from "@/lib/site";

/** The studio in four figures. */
export function Numbers() {
  return (
    <section className="gutter pb-28 md:pb-44">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4">
        {metrics.map((metric, index) => (
          <Fade
            key={metric.label}
            delay={index * 0.08}
            className="flex flex-col-reverse justify-end gap-3"
          >
            <dt className="max-w-[16ch] text-smoke">{metric.label}</dt>
            <dd className="text-[clamp(3.5rem,8vw,8.5rem)] leading-[0.9] font-thin tracking-[-0.05em]">
              <Counter value={metric.value} suffix={metric.suffix} />
            </dd>
          </Fade>
        ))}
      </dl>
    </section>
  );
}
