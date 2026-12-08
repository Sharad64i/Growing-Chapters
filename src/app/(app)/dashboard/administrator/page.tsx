import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CreditCard,
  GraduationCap,
  Users,
} from "lucide-react";

import { ActivityFeed } from "@/components/shared/activity-feed";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { MiniBarChart } from "@/components/shared/charts";
import { PageHeader } from "@/components/shared/page-header";
import { PreviewNotice } from "@/components/shared/preview-notice";
import { SectionCard } from "@/components/shared/section-card";
import { StatGrid } from "@/features/dashboard/components/stat-grid";
import { administratorPreview } from "@/features/dashboard/data/preview";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Administrator dashboard",
};

export const instant = false;

type Flag = (typeof administratorPreview.flags)[number];

const flagColumns: readonly DataTableColumn<Flag>[] = [
  {
    key: "student",
    header: "Student",
    cell: (row) => (
      <span className="font-medium text-foreground">{row.name}</span>
    ),
  },
  {
    key: "class",
    header: "Class",
    cell: (row) => <span className="text-muted-foreground">{row.className}</span>,
  },
  {
    key: "signal",
    header: "Signal",
    cell: (row) => <StatusBadge tone={row.tone}>{row.signal}</StatusBadge>,
  },
  {
    key: "detail",
    header: "Detail",
    cell: (row) => (
      <span className="block max-w-72 whitespace-normal text-muted-foreground">
        {row.detail}
      </span>
    ),
  },
];

export default async function AdministratorDashboardPage() {
  await requireRoleAccess("administrator");

  return (
    <div className="space-y-6">
      <PreviewNotice />

      <PageHeader
        eyebrow="School overview · Monday, 7 December"
        title="Welcome back, Amara"
        description="A clear view of enrolment, attendance and the priorities that need your attention today."
        actions={
          <>
            <Button variant="outline" size="lg" asChild>
              <Link href="/dashboard/administrator/school">
                School overview
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
            <Button size="lg" asChild>
              <Link href="/dashboard/administrator/students">
                Manage students
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          </>
        }
      />

      <StatGrid
        stats={administratorPreview.stats}
        icons={[Users, CalendarDays, GraduationCap, CreditCard]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Enrolment by class"
          description="1,188 students across Classes 1–12"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/administrator/students">
                View students
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          }
        >
          <MiniBarChart
            data={administratorPreview.enrolment}
            totalLabel="Total enrolment"
            totalValue="1,188"
          />
        </SectionCard>

        <SectionCard
          title="Recent activity"
          description="Across the school this week"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/administrator/notifications">View all</Link>
            </Button>
          }
        >
          <ActivityFeed items={administratorPreview.activities} />
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Students needing attention"
          description="Signals from attendance, assessment and engagement"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/administrator/analytics">
                Open analytics
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          }
        >
          <DataTable
            columns={flagColumns}
            rows={administratorPreview.flags}
            getRowKey={(row) => row.name}
            className="min-w-[620px]"
          />
        </SectionCard>

        <SectionCard
          title="Announcements"
          description="Recently shared with families and staff"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/administrator/notifications">Manage</Link>
            </Button>
          }
          contentClassName="pt-0"
        >
          <ul className="divide-y divide-border">
            {administratorPreview.announcements.map((announcement) => (
              <li key={announcement.title} className="space-y-1 py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-medium text-foreground">
                  {announcement.title}
                </p>
                <p className="text-sm leading-5 text-muted-foreground">
                  {announcement.body}
                </p>
                <p className="text-[11px] text-muted-foreground/80">
                  {announcement.audience} · {announcement.date}
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
