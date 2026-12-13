import { SectionHeading } from "@/features/marketing/components/section-heading";
import { principles } from "@/features/marketing/content";

export function WhoWeAre() {
  return (
    <section id="who-we-are" className="scroll-mt-24 border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Who we are"
              title="A school platform built around the whole journey."
            />
            <div className="mt-6 space-y-4 text-base leading-7 text-muted-foreground">
              <p>
                Schools already hold the record of a child&rsquo;s school life.
                Too often that record is split across registers, spreadsheets and
                group chats: one system for marks, another for attendance, and
                another for the conversation that mattered most.
              </p>
              <p>
                Next Chapter brings it together. One student record, with a view
                for each person responsible for them: the administrator running
                the school, the teacher marking forty scripts, the student
                working out where they stand, and the family waiting for a sign
                that things are going well.
              </p>
              <p>
                We build for the ordinary school day rather than the demo. That
                means boring reliability behind the scenes, and screens that
                answer a real question quickly.
              </p>
            </div>

            <figure className="mt-8 border-l-2 border-accent-foreground/40 pl-4">
              <blockquote className="font-heading text-lg leading-7 text-foreground">
                The measure of a school platform is not how many screens it has.
                It is whether the right person can find the right thing at the
                right moment.
              </blockquote>
            </figure>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:mt-2">
            {principles.map((principle) => {
              const Icon = principle.icon;

              return (
                <article
                  key={principle.title}
                  className="surface flex h-full flex-col p-5"
                >
                  <span className="flex size-9 items-center justify-center rounded-[10px] bg-accent text-accent-foreground">
                    <Icon className="size-4.5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-heading text-base font-medium">
                    {principle.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                    {principle.detail}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
