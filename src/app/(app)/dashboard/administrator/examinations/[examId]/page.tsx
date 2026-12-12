import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, CalendarDays, Pencil } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExamPublishForm } from "@/features/examinations/components/exam-publish-form";
import { ExamScheduleForm } from "@/features/examinations/components/exam-schedule-form";
import { ExamScheduleTable } from "@/features/examinations/components/exam-schedule-table";
import {
  examTypeLabel,
  formatExamDate,
} from "@/features/examinations/format";
import {
  getExamDetail,
  getExamMarkCounts,
  getExamOptions,
} from "@/features/examinations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Exam timetable",
};

export const instant = false;

export default async function AdminExamDetailPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { examId } = await params;
  const detail = await getExamDetail(examId);

  if (!detail) {
    notFound();
  }

  const options = await getExamOptions();
  const { exam, schedules } = detail;
  const markCounts = await getExamMarkCounts(
    schedules.map((schedule) => schedule.id),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title={exam.name}
        description={`${examTypeLabel(exam.exam_type)} · ${exam.academicYearName} · ${formatExamDate(
          exam.starts_on,
        )} – ${formatExamDate(exam.ends_on)}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/dashboard/administrator/examinations">
                <ArrowLeft className="size-4" aria-hidden />
                All exams
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/dashboard/administrator/examinations/${exam.id}/edit`}>
                <Pencil className="size-4" aria-hidden />
                Edit exam
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title="Exam details"
          description="Assessment window and instructions for staff."
        >
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Type
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {examTypeLabel(exam.exam_type)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Academic year
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {exam.academicYearName}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Starts
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {formatExamDate(exam.starts_on)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Ends
              </dt>
              <dd className="mt-1 text-sm text-foreground">
                {formatExamDate(exam.ends_on)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Description
              </dt>
              <dd className="mt-1 text-sm leading-6 text-muted-foreground">
                {exam.description ?? "No description added."}
              </dd>
            </div>
          </dl>
        </SectionCard>

        <SectionCard
          title="Visibility"
          description="Publishing shares the timetable with students and guardians."
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant={exam.published_at ? "secondary" : "outline"}>
                {exam.published_at ? "Published" : "Draft"}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {exam.published_at
                  ? `Published ${formatExamDate(exam.published_at.slice(0, 10))}`
                  : "Staff-only until published"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              {schedules.length} paper{schedules.length === 1 ? "" : "s"} in this
              exam.
            </p>
            <ExamPublishForm
              examId={exam.id}
              published={exam.published_at !== null}
            />
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Add exam paper"
        description="One paper per class/section and subject. Conflicts are validated on save."
      >
        <ExamScheduleForm
          mode="create"
          exam={exam}
          options={options}
          cancelHref={`/dashboard/administrator/examinations/${exam.id}`}
        />
      </SectionCard>

      <SectionCard
        title="Exam timetable"
        description="Papers ordered by date and start time."
        action={
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/administrator/timetable">
              <CalendarDays className="size-4" aria-hidden />
              Weekly timetable
            </Link>
          </Button>
        }
      >
        {schedules.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No papers yet"
            description="Add the first paper above to build this exam's timetable."
          />
        ) : (
          <ExamScheduleTable
            schedules={schedules}
            markCounts={markCounts}
            marksHref={(schedule) =>
              `/dashboard/administrator/examinations/${exam.id}/schedules/${schedule.id}/marks`
            }
            editHref={(schedule) =>
              `/dashboard/administrator/examinations/${exam.id}/schedules/${schedule.id}/edit`
            }
          />
        )}
      </SectionCard>
    </div>
  );
}
