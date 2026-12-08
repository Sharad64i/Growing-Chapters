import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  ClipboardCheck,
  MessageSquare,
  Target,
  TrendingUp,
} from "lucide-react";

import { AttendanceBar } from "@/components/shared/charts";
import { PageHeader } from "@/components/shared/page-header";
import { PreviewNotice } from "@/components/shared/preview-notice";
import { SectionCard } from "@/components/shared/section-card";
import { StatGrid } from "@/features/dashboard/components/stat-grid";
import { parentPreview } from "@/features/dashboard/data/preview";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRoleAccess } from "@/lib/auth/guards";
import { cn } from "cn";

export const metadata: Metadata = {
  title: "Parent dashboard",
};

export const instant = false;

const eventDot = {
  positive: "bg-success",
  warning: "bg-warning",
  critical: "bg-destructive",
  info: "bg-info",
  neutral: "bg-border",
} as const;

export default async function ParentDashboardPage() {
  await requireRoleAccess("parent");

  const { child, attendance } = parentPreview;
  const attendanceRate = Math.round((attendance.present / attendance.total) * 100);

  return (
    <div className="space-y-6">
      <PreviewNotice />

      <PageHeader
        eyebrow="Family overview · Term 2, Week 6"
        title="Welcome, Priya"
        description="Maya's progress, attendance and the latest feedback from her teachers."
        actions={
          <>
            <Button variant="outline" size="lg" asChild>
              <Link href="/dashboard/parent/notifications">
                School messages
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
            <Button size="lg" asChild>
              <Link href="/dashboard/parent/analytics">
                Progress report
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Button>
          </>
        }
      />

      <StatGrid
        stats={parentPreview.stats}
        icons={[CalendarCheck, ClipboardCheck, TrendingUp, MessageSquare]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          title="Maya at a glance"
          description="Class 8 · Section B"
          action={<Badge variant="secondary">Orion house</Badge>}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <UserAvatar name={child.name} size="lg" />
              <div className="min-w-0">
                <p className="font-heading text-base font-semibold text-foreground">
                  {child.name}
                </p>
                <p className="text-sm text-muted-foreground">{child.className}</p>
                <p className="text-xs text-muted-foreground">
                  Tutor: {child.tutor}
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                Strengths
              </p>
              <div className="flex flex-wrap gap-1.5">
                {child.strengths.map((strength) => (
                  <Badge key={strength} variant="outline" className="font-normal">
                    {strength}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex gap-2 rounded-lg bg-muted/50 p-3">
              <Target className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="text-xs font-medium text-foreground">
                  Current focus
                </p>
                <p className="text-xs leading-5 text-muted-foreground">
                  {child.focus}
                </p>
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Attendance"
          description="This term"
          action={
            <StatusBadge tone={attendanceRate >= 95 ? "positive" : "warning"}>
              {attendanceRate}% present
            </StatusBadge>
          }
        >
          <AttendanceBar
            present={attendance.present}
            absent={attendance.absent}
            late={attendance.late}
            total={attendance.total}
          />
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            Attendance is above the school expectation of 95%. One late arrival
            was recorded on 18 November.
          </p>
        </SectionCard>

        <SectionCard
          title="Upcoming"
          description="Dates for your diary"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/parent/academics">Calendar</Link>
            </Button>
          }
        >
          <ul className="divide-y divide-border">
            {parentPreview.events.map((event) => (
              <li key={event.title} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    eventDot[event.tone ?? "neutral"],
                  )}
                  aria-hidden
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {event.title}
                  </p>
                  <p className="text-xs font-medium text-muted-foreground">
                    {event.date}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    {event.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Teacher feedback"
          description="Recent comments from Maya's teachers"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/parent/examinations">All reports</Link>
            </Button>
          }
        >
          <ul className="space-y-4">
            {parentPreview.feedback.map((feedback) => (
              <li
                key={feedback.author}
                className="rounded-lg border border-border p-4"
              >
                <p className="text-sm leading-6 text-foreground">
                  “{feedback.quote}”
                </p>
                <div className="mt-3 flex items-center gap-2.5">
                  <UserAvatar name={feedback.author} size="sm" />
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      {feedback.author}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {feedback.role} · {feedback.date}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="Messages"
          description="2 unread from school"
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/parent/notifications">Open inbox</Link>
            </Button>
          }
        >
          <ul className="divide-y divide-border">
            {parentPreview.messages.map((message) => (
              <li key={message.subject} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {message.unread ? (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-primary"
                          aria-label="Unread"
                        />
                      ) : null}
                      <p className="truncate text-sm font-medium text-foreground">
                        {message.subject}
                      </p>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {message.from} · {message.time}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {message.preview}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    </div>
  );
}
