import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CalendarCheck,
  ClipboardList,
  HeartHandshake,
  Star,
  TrendingUp,
} from "lucide-react";

import { AssignmentList } from "@/components/shared/assignment-list";
import { PageHeader } from "@/components/shared/page-header";
import { PreviewNotice } from "@/components/shared/preview-notice";
import { ProgressBar } from "@/components/shared/charts";
import { ScheduleList } from "@/components/shared/schedule-list";
import { SectionCard } from "@/components/shared/section-card";
import { StatGrid } from "@/features/dashboard/components/stat-grid";
import { studentPreview } from "@/features/dashboard/data/preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Student dashboard",
};

export const instant = false;

export default async function StudentDashboardPage() {
  await requireRoleAccess("student");

  return (
    <div className="space-y-6">
      <PreviewNotice />

      <PageHeader
        eyebrow="My learning · Term 2, Week 6"
        title="Welcome back, Maya"
        description="Your classes, assignments and the next steps on your learning roadmap."
        actions={
          <>
            <Button variant="outline" size="lg" asChild>
              <Link href="/dashboard/student/learning">
                My roadmap
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
            <Button size="lg" asChild>
              <Link href="/dashboard/student/assignments">
                All assignments
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          </>
        }
      />

      <StatGrid
        stats={studentPreview.stats}
        icons={[CalendarCheck, ClipboardList, TrendingUp, Star]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Today's timetable"
          description="Monday, 7 December · Class 8B"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/student/academics">
                Full timetable
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          }
        >
          <ScheduleList items={studentPreview.schedule} highlightIndex={1} />
        </SectionCard>

        <SectionCard
          title="Assignments"
          description="3 due this week"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/student/assignments">View all</Link>
            </Button>
          }
        >
          <AssignmentList items={studentPreview.assignments} />
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Subject progress"
          description="Current score against your personal target"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/student/analytics">Progress report</Link>
            </Button>
          }
        >
          <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {studentPreview.subjects.map((subject) => (
              <ProgressBar
                key={subject.subject}
                label={subject.subject}
                value={subject.score}
                detail={`${subject.detail} · target ${subject.target}%`}
                tone={subject.tone === "positive" ? "positive" : "warning"}
              />
            ))}
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard
            title="Wellbeing check-in"
            className="border-primary/15 bg-accent/30"
          >
            <div className="space-y-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <HeartHandshake className="size-4.5" aria-hidden />
              </span>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">
                  How is this week feeling?
                </p>
                <p className="text-sm leading-5 text-muted-foreground">
                  A quick check-in helps your tutor know when to offer support.
                  Your answers stay private to the pastoral team.
                </p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard/student/wellbeing">
                  Open check-in
                  <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="Latest achievement">
            <div className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning-foreground">
                <Award className="size-4.5" aria-hidden />
              </span>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {studentPreview.highlight.title}
                  </p>
                  <Badge variant="secondary" className="text-[10px]">
                    {studentPreview.highlight.tag}
                  </Badge>
                </div>
                <p className="text-sm leading-5 text-muted-foreground">
                  {studentPreview.highlight.detail}
                </p>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
