import type { Metadata } from "next";
import { Fade, RevealText } from "@/components/motion/Reveal";
import { EnquiryForm } from "@/components/site/EnquiryForm";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Start a project with The Whole 9 Yards. Email, call or send a few details about your space.",
};

export default function ContactPage() {
  return (
    <>
      <header className="gutter pt-36 md:pt-44">
        <RevealText
          as="h1"
          immediate
          delay={0.1}
          text="Tell us about your space."
          className="display-xl max-w-[12ch]"
        />
      </header>

      <section className="gutter grid gap-16 pt-16 pb-28 md:pt-24 md:pb-44 lg:grid-cols-12">
        <Fade immediate delay={0.5} className="lg:col-span-6">
          <EnquiryForm />
        </Fade>

        <Fade immediate delay={0.65} className="flex flex-col gap-10 lg:col-span-4 lg:col-start-9">
          <div className="flex flex-col items-start gap-1.5">
            <h2 className="note mb-2 text-smoke">Or reach Sana directly</h2>
            <a href={`mailto:${site.email}`} className="link-line lead">
              {site.email}
            </a>
            <a href={site.phoneHref} className="link-line lead">
              {site.phone}
            </a>
          </div>
          <div className="flex flex-col items-start gap-1.5">
            <h2 className="note mb-2 text-smoke">Follow the work</h2>
            <a href={site.instagram} target="_blank" rel="noreferrer" className="link-line lead">
              {site.instagramHandle}
            </a>
          </div>
          <div>
            <h2 className="note mb-2 text-smoke">Studio</h2>
            <p className="lead">{site.location}</p>
          </div>
          <p className="max-w-[40ch] border-t border-ink/12 pt-8 text-smoke">
            We take on a limited number of projects each quarter. Share floor plans, Pinterest
            boards or simply your wish list, and we will guide you through the next steps.
          </p>
        </Fade>
      </section>
    </>
  );
}
