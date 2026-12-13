import { ChevronDown } from "lucide-react";

import { SectionHeading } from "@/features/marketing/components/section-heading";
import { faqs } from "@/features/marketing/content";

export function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-24 border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Questions"
              title="What schools ask before a walkthrough."
              description="If something important is missing here, the preview is the fastest way to check it against sample data."
            />
          </div>

          <div className="border-t border-border">
            {faqs.map((faq) => (
              <details key={faq.question} className="group border-b border-border">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 text-sm font-medium transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                  <span>{faq.question}</span>
                  <ChevronDown
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="max-w-2xl pb-4 text-sm leading-6 text-muted-foreground">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
