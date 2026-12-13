import { Check } from "lucide-react";

import { SectionHeading } from "@/features/marketing/components/section-heading";
import {
  pillars,
  portals,
  statusLabels,
  type MarketingStatus,
} from "@/features/marketing/content";

const statusStyles: Record<MarketingStatus, string> = {
  live: "bg-primary/10 text-primary",
  progress: "bg-accent text-accent-foreground",
  planned: "bg-muted text-muted-foreground",
};

function StatusTag({ status }: { status: MarketingStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${statusStyles[status]}`}
    >
      <span className="size-1 rounded-full bg-current" aria-hidden />
      {statusLabels[status]}
    </span>
  );
}

export function PlatformSection() {
  return (
    <section
      id="platform"
      className="scroll-mt-24 border-b border-border bg-muted/40"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            eyebrow="What we do"
            title="One platform for the academic, personal and future journey."
            description="Eighteen connected capabilities, grouped the way a school actually works. Each one carries its honest status."
          />
          <ul className="flex flex-wrap gap-2 lg:shrink-0">
            {(["live", "progress", "planned"] as const).map((status) => (
              <li key={status}>
                <StatusTag status={status} />
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;

            return (
              <article key={pillar.title} className="surface flex flex-col p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-heading text-lg font-medium">
                      {pillar.title}
                    </h3>
                    <p className="text-[11px] font-medium tracking-[0.1em] text-muted-foreground uppercase">
                      {pillar.kicker}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-6 text-muted-foreground">
                  {pillar.summary}
                </p>

                <ul className="mt-5 border-t border-border">
                  {pillar.items.map((item) => (
                    <li
                      key={item.name}
                      className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-b-0"
                    >
                      <div>
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                          {item.detail}
                        </p>
                      </div>
                      <StatusTag status={item.status} />
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function PortalsSection() {
  return (
    <section id="portals" className="scroll-mt-24 border-b border-border">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <SectionHeading
          eyebrow="Portals"
          title="Four roles, one student record."
          description="Every role sees the same school from a different angle. None of them sees more than their relationship allows."
        />

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {portals.map((portal) => {
            const Icon = portal.icon;

            return (
              <article key={portal.role} className="surface flex flex-col p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-accent text-accent-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-heading text-lg font-medium">
                      {portal.role}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {portal.description}
                    </p>
                  </div>
                </div>

                <ul className="mt-5 space-y-2.5 border-t border-border pt-5">
                  {portal.points.map((point) => (
                    <li key={point} className="flex gap-2.5">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-primary"
                        aria-hidden
                      />
                      <span className="text-sm leading-6 text-muted-foreground">
                        {point}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
