import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  FolderTree,
  ShieldCheck,
} from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { PreviewNotice } from "@/components/shared/preview-notice";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { getModule, moduleStatusLabels } from "@/config/modules";
import type {
  DashboardRole,
  ModuleKey,
  ModuleStatus,
} from "@/types/domain";

const statusTone: Record<ModuleStatus, "positive" | "info" | "neutral"> = {
  foundation: "positive",
  in_progress: "info",
  planned: "neutral",
};

export function ModulePlaceholderPage({
  moduleKey,
  role = "administrator",
}: {
  moduleKey: ModuleKey;
  role?: DashboardRole;
}) {
  const domainModule = getModule(moduleKey);

  return (
    <div className="space-y-6">
      <PreviewNotice compact />

      <PageHeader
        eyebrow="Module foundation"
        title={domainModule.name}
        description={domainModule.summary}
        actions={
          <>
            <StatusBadge tone={statusTone[domainModule.status]}>
              {moduleStatusLabels[domainModule.status]}
            </StatusBadge>
            <Button variant="outline" size="lg" asChild>
              <Link href={`/dashboard/${role}`}>
                <ArrowLeft className="size-3.5" aria-hidden />
                Back to dashboard
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Planned capabilities"
          description="The scope this module will own during the 30-day build"
        >
          <ul className="grid gap-3 sm:grid-cols-2">
            {domainModule.capabilities.map((capability) => (
              <li key={capability} className="flex gap-2.5 text-sm leading-6">
                <Circle
                  className="mt-1.5 size-3 shrink-0 text-muted-foreground/60"
                  aria-hidden
                />
                <span className="text-foreground">{capability}</span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="Foundation status"
          description="What is true today"
          contentClassName="space-y-3"
        >
          <div className="flex gap-2.5">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            <p className="text-sm leading-5 text-muted-foreground">
              Route, navigation and domain boundary are wired into the
              application shell.
            </p>
          </div>
          <div className="flex gap-2.5">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            <p className="text-sm leading-5 text-muted-foreground">
              Shared UI primitives and role-aware layouts are available.
            </p>
          </div>
          <div className="flex gap-2.5">
            <FolderTree className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <p className="text-sm leading-5 text-muted-foreground">
              Feature code belongs in{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
                src/features/{domainModule.key}
              </code>
              .
            </p>
          </div>
          <div className="flex gap-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <p className="text-sm leading-5 text-muted-foreground">
              No data is read or written yet. Nothing on this page is a live
              school record.
            </p>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="What happens next"
        description="A consistent delivery sequence keeps the module boundaries clean"
      >
        <ol className="grid gap-4 md:grid-cols-3">
          <li className="rounded-lg border border-border p-4">
            <span className="numeric text-xs font-semibold text-primary">01</span>
            <p className="mt-2 text-sm font-medium text-foreground">
              Model the domain
            </p>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Add tables, relationships, indexes and RLS policies with a
              migration. Keep tenant isolation explicit.
            </p>
          </li>
          <li className="rounded-lg border border-border p-4">
            <span className="numeric text-xs font-semibold text-primary">02</span>
            <p className="mt-2 text-sm font-medium text-foreground">
              Build the server layer
            </p>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Add typed queries, Zod validation and server actions. Resolve the
              school from membership, never from the client.
            </p>
          </li>
          <li className="rounded-lg border border-border p-4">
            <span className="numeric text-xs font-semibold text-primary">03</span>
            <p className="mt-2 text-sm font-medium text-foreground">
              Ship the role experience
            </p>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              Replace this placeholder with focused screens for administrators,
              teachers, students or parents.
            </p>
          </li>
        </ol>
      </SectionCard>
    </div>
  );
}
