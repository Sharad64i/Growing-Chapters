import type { Metadata } from "next";
import Link from "next/link";
import { Award, GraduationCap } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { ExamScheduleList } from "@/features/examinations/components/exam-schedule-list";
import { ExamResults } from "@/features/examinations/components/exam-results";
import {
  getParentExamResults,
  getParentExamSchedules,
} from "@/features/examinations/server/queries";
import {
  getParentPortalContext,
  listResultsForStudent,
} from "@/features/parents/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Examinations" };
export const instant = false;

export default async function ParentExaminationsPage() {
  await requireRoleAccess("parent");

  const portal = await getParentPortalContext();
  const children = portal?.linkedStudents ?? [];

  const summaries = await Promise.all(
    children.map(async (student) => {
      const [items, scheduleResult, examResults] = await Promise.all([
        listResultsForStudent(student.id),
        getParentExamSchedules(student.id),
        getParentExamResults(student.id),
      ]);

      return {
        student,
        items,
        schedules: scheduleResult?.schedules ?? [],
        examResults,
      };
    }),
  );

  const hasSchedules = summaries.some((summary) => summary.schedules.length > 0);
  const hasResults = summaries.some((summary) => summary.examResults.length > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Progress"
        title="Examinations"
        description="Published exam timetables and results for your linked children."
      />

      <SectionCard
        title="Exam timetable"
        description="Papers shared by the school for each child's class and section."
      >
        {summaries.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No linked children"
            description="Once your account is linked to a child, their exam timetable will appear here."
          />
        ) : !hasSchedules ? (
          <EmptyState
            icon={Award}
            title="No exams published"
            description="Exam timetables appear here once the school publishes them for your child's class."
          />
        ) : (
          <div className="space-y-8">
            {summaries
              .filter((summary) => summary.schedules.length > 0)
              .map(({ student, schedules }) => (
                <div key={student.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-heading text-base font-semibold text-foreground">
                        {student.first_name} {student.last_name}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {student.className ?? "Class not assigned"}
                        {student.sectionName ? ` · Section ${student.sectionName}` : ""}
                      </p>
                    </div>
                    <Button size="sm" variant="ghost" asChild>
                      <Link href={`/dashboard/parent/children/${student.id}`}>
                        View child
                      </Link>
                    </Button>
                  </div>
                  <ExamScheduleList
                    schedules={schedules}
                    showClassName={false}
                  />
                </div>
              ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Exam results"
        description="Published marks, percentage and grade for each child's scheduled exams."
      >
        {summaries.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No linked children"
            description="Once your account is linked to a child, their exam results will appear here."
          />
        ) : !hasResults ? (
          <EmptyState
            icon={GraduationCap}
            title="No exam results published"
            description="Results appear here once the school publishes an exam and teachers enter marks."
          />
        ) : (
          <div className="space-y-8">
            {summaries
              .filter((summary) => summary.examResults.length > 0)
              .map(({ student, examResults }) => (
                <div key={student.id} className="space-y-3">
                  <div>
                    <h3 className="font-heading text-base font-semibold text-foreground">
                      {student.first_name} {student.last_name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {student.className ?? "Class not assigned"}
                      {student.sectionName
                        ? ` · Section ${student.sectionName}`
                        : ""}
                    </p>
                  </div>
                  <ExamResults summaries={examResults} />
                </div>
              ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Results by child"
        description="Open a child to see full results."
      >
        {summaries.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No linked children"
            description="Once your account is linked to a child, results will appear here."
          />
        ) : (
          <ul className="divide-y divide-border">
            {summaries.map(({ student, items }) => (
              <li
                key={student.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {student.first_name} {student.last_name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {items.length > 0
                      ? `${items.length} result(s)`
                      : "No results yet"}
                  </p>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link href={`/dashboard/parent/children/${student.id}`}>
                    View details
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
