import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  TrendingUp,
  Users,
} from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { PreviewNotice } from "@/components/shared/preview-notice";
import { ScheduleList } from "@/components/shared/schedule-list";
import { SectionCard } from "@/components/shared/section-card";
import { StatGrid } from "@/features/dashboard/components/stat-grid";
import { teacherPreview } from "@/features/dashboard/data/preview";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { requireRoleAccess } from "@/lib/auth/guards";
import { cn } from "cn";

export const metadata: Metadata = {
  title: "Teacher dashboard",
};

export const instant = false;

const noteTone = {
  positive: "border-l-success",
  warning: "border-l-warning",
  info: "border-l-info",
  critical: "border-l-destructive",
  neutral: "border-l-border",
} as const;

const noteLabel = {
  positive: "Doing well",
  warning: "Needs support",
  info: "Next step",
  critical: "Urgent",
  neutral: "Note",
} as const;

export default async function TeacherDashboardPage() {
  await requireRoleAccess("teacher");

  return (
    <div className="space-y-6">
      <PreviewNotice />

      <PageHeader
        eyebrow="Teaching overview · Term 2, Week 6"
        title="Good morning, Daniel"
        description="Your timetable, marking queue and the students who need a check-in today."
        actions={
          <>
            <Button variant="outline" size="lg" asChild>
              <Link href="/dashboard/teacher/students">
                My students
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
            <Button size="lg" asChild>
              <Link href="/dashboard/teacher/assignments">
                Open assignments
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          </>
        }
      />

      <StatGrid
        stats={teacherPreview.stats}
        icons={[CalendarDays, Users, ClipboardCheck, TrendingUp]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Today's schedule"
          description="Monday, 7 December · Riverside Campus"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/teacher/academics">
                Full timetable
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          }
        >
          <ScheduleList items={teacherPreview.schedule} highlightIndex={1} />
        </SectionCard>

        <SectionCard
          title="Grading queue"
          description="28 submissions to review"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/teacher/examinations">Gradebook</Link>
            </Button>
          }
        >
          <ul className="space-y-3">
            {teacherPreview.grading.map((item) => (
              <li
                key={item.title}
                className="rounded-lg border border-border p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{item.detail}</p>
                  </div>
                  <StatusBadge tone={item.tone}>{item.due}</StatusBadge>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          title="Class pulse"
          description="Attendance this week"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/teacher/analytics">Details</Link>
            </Button>
          }
        >
          <ul className="space-y-4">
            {teacherPreview.classPulse.map((item) => (
              <li key={item.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {item.label}
                  </span>
                  <span className="numeric text-sm font-semibold text-foreground">
                    {item.value}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${item.value}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          className="lg:col-span-2"
          title="Student notes"
          description="Observations worth acting on this week"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/teacher/students">
                All students
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          }
        >
          <ul className="space-y-3">
            {teacherPreview.notes.map((note) => (
              <li
                key={note.name}
                className={cn(
                  "rounded-r-lg border-l-2 bg-muted/35 px-3 py-2.5",
                  noteTone[note.tone],
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {note.name}
                  </p>
                  <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                    {noteLabel[note.tone]}
                  </span>
                </div>
                <p className="mt-0.5 text-sm leading-5 text-muted-foreground">
                  {note.detail}
                </p>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
