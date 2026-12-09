import { ScrollWords } from "@/components/motion/ScrollWords";
import { Fade } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/site/Button";

export function Statement() {
  return (
    <section className="gutter py-28 md:py-48">
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-10 lg:col-start-2">
          <ScrollWords
            className="display-md"
            text="The Whole 9 Yards designs homes, holiday homes and workspaces that feel collected over time. We listen intently, study how you live, and translate that into calm, refined rooms that are livable, tactile and deeply personal."
          />
          <Fade className="mt-12">
            <ButtonLink href="/studio" variant="outline">
              About the studio
            </ButtonLink>
          </Fade>
        </div>
      </div>
    </section>
  );
}
