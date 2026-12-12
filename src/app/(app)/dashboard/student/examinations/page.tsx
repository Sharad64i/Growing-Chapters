import type { Metadata } from "next";
import Link from "next/link";
import { Award, GraduationCap } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ExamScheduleList } from "@/features/examinations/components/exam-schedule-list";
import { ExamResults } from "@/features/examinations/components/exam-results";
import {
  getStudentExamResults,
  getStudentExamSchedules,
  listStudentExamResults,
} from "@/features/examinations/server/queries";
import { getCurrentStudentContext } from "@/features/students/server/current-student";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Examinations",
};

export const instant = false;

export default async function StudentExaminationsPage() {
  await requireRoleAccess("student");

  const studentContext = await getCurrentStudentContext();

  if (!studentContext) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="My learning" title="Examinations" />
        <SectionCard title="No student record linked">
          <EmptyState
            icon={Award}
            title="No student record linked"
            description="Your exam timetable appears once your student record is linked to your account."
          />
        </SectionCard>
      </div>
    );
  }

  const [scheduleResult, results, examResults] = await Promise.all([
    getStudentExamSchedules(studentContext.student.id),
    listStudentExamResults(studentContext.student.id),
    getStudentExamResults(studentContext.student.id),
  ]);

  const schedules = scheduleResult?.schedules ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="My learning"
        title="Examinations"
        description={`Exam timetable and published marks for ${studentContext.className ?? "your class"}${
          studentContext.sectionName ? ` · Section ${studentContext.sectionName}` : ""
        }.`}
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/student/timetable">Weekly timetable</Link>
          </Button>
        }
      />

      <SectionCard
        title="Exam timetable"
        description="Published papers for your enrolled class and section."
      >
        {schedules.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No exams scheduled"
            description="Your exam timetable appears here once the school publishes it for your class."
          />
        ) : (
          <ExamScheduleList schedules={schedules} showClassName={false} />
        )}
      </SectionCard>

      <SectionCard
        title="Exam results"
        description="Published marks, percentage and grade for scheduled exams. Absent papers count as zero."
      >
        {examResults.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No exam results yet"
            description="Results appear here once the school publishes the exam and your teachers enter marks."
          />
        ) : (
          <ExamResults summaries={examResults} />
        )}
      </SectionCard>

      <SectionCard
        title="Other published marks"
        description="Assessment scores shared by your teachers."
      >
        {results.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No marks yet"
            description="Published assessment scores will appear here."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Assessment</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Remarks</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((result) => (
                  <TableRow key={result.id}>
                    <TableCell className="font-medium">
                      {result.assessment_name}
                      {result.term ? (
                        <span className="block text-xs text-muted-foreground">
                          {result.term}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>{result.subject_name}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {result.score ?? "—"}
                      {result.max_score != null ? ` / ${result.max_score}` : ""}
                    </TableCell>
                    <TableCell>{result.grade ?? "—"}</TableCell>
                    <TableCell className="max-w-56 text-sm text-muted-foreground">
                      {result.remarks ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
