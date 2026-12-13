import { ShieldCheck } from "lucide-react";

import { SectionHeading } from "@/features/marketing/components/section-heading";
import {
  statusBoard,
  statusLabels,
  steps,
  trustPoints,
  type MarketingStatus,
} from "@/features/marketing/content";

const statusStyles: Record<MarketingStatus, string> = {
  live: "bg-primary/10 text-primary",
  progress: "bg-accent text-accent-foreground",
  planned: "bg-card text-muted-foreground ring-1 ring-border",
};

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 border-b border-border bg-muted/40"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <SectionHeading
          eyebrow="How it works"
          title="From an empty school to a running term."
          description="Setup is deliberately unglamorous. The value arrives when the term starts and every role is looking at the same record."
        />

        <ol className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <li key={step.title} className="border-t-2 border-border pt-5">
                <div className="flex items-center justify-between">
                  <span className="numeric text-[11px] font-semibold tracking-[0.16em] text-muted-foreground">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <Icon className="size-4 text-primary" aria-hidden />
                </div>
                <h3 className="mt-3 font-heading text-base font-medium">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  {step.detail}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export function SecuritySection() {
  return (
    <section id="security" className="scroll-mt-24 border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Security and trust"
              title="Access is a product feature, not a setting."
              description="School data is sensitive by default. The architecture assumes someone will try the URL, the API or the wrong account."
            />

            <div className="surface mt-8 flex gap-3 p-4">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-sm font-medium">Enforced twice</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Application guards decide whether a request may proceed. Row-level
                  security decides which rows a request may touch. Neither is
                  trusted on its own.
                </p>
              </div>
            </div>
          </div>

          <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:mt-1">
            {trustPoints.map((point) => (
              <li key={point.title} className="border-t border-border pt-4">
                <h3 className="text-sm font-medium">{point.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                  {point.detail}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function StatusSection() {
  return (
    <section
      id="status"
      className="scroll-mt-24 border-b border-border bg-muted/40"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <SectionHeading
          eyebrow="Build status"
          title="An honest view of what is ready."
          description="The core school day is implemented and verified against a local Supabase stack. Everything else is labelled rather than implied."
        />

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          {statusBoard.map((column) => (
            <div key={column.label} className="surface flex flex-col p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-heading text-base font-medium">
                  {column.label}
                </h3>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium ${statusStyles[column.status]}`}
                >
                  <span className="size-1 rounded-full bg-current" aria-hidden />
                  {statusLabels[column.status]}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                {column.detail}
              </p>
              <ul className="mt-4 space-y-1.5 border-t border-border pt-4">
                {column.items.map((item) => (
                  <li key={item} className="text-sm text-foreground">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-6 max-w-3xl text-xs leading-5 text-muted-foreground">
          Verification currently covers local Postgres migrations, row-level
          security checks and the Playwright suite. Production verification for a
          hosted Supabase project is still being recorded, and this page will say
          so until it is done.
        </p>
      </div>
    </section>
  );
}
