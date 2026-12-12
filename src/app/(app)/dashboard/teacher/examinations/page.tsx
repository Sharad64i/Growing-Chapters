import type { Metadata } from "next";
import Link from "next/link";
import { Award } from "lucide-react";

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
import { formatExamDate } from "@/features/examinations/format";
import {
  getExamMarkCounts,
  getTeacherExamSchedules,
} from "@/features/examinations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Exam timetable",
};

export const instant = false;

export default async function TeacherExaminationsPage() {
  await requireRoleAccess("teacher");

  const result = await getTeacherExamSchedules();

  if (!result) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Assessment" title="Examinations" />
        <SectionCard title="No teacher profile linked">
          <EmptyState
            icon={Award}
            title="No teacher profile linked"
            description="Your exam timetable appears once your teacher profile is linked to your account."
          />
        </SectionCard>
      </div>
    );
  }

  const schedules = result.schedules;
  const markCounts = await getExamMarkCounts(
    schedules.map((schedule) => schedule.id),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment"
        title="Exam timetable"
        description={`Papers for classes you teach, ${result.teacher.first_name} ${result.teacher.last_name}.`}
      />

      <SectionCard
        title="Your exam papers"
        description="Read-only. School managers build and publish the exam timetable."
      >
        {schedules.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No exam papers scheduled"
            description="Papers for your classes will appear here once the school adds them to an exam."
          />
        ) : (
          <ExamScheduleList schedules={schedules} />
        )}
      </SectionCard>

      <SectionCard
        title="Marks entry"
        description="Enter marks for papers in classes you are assigned to. Results become visible to students and guardians when the exam is published."
      >
        {schedules.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No papers to mark"
            description="Marks entry opens once the school adds papers for your classes."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exam</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Entered</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedules.map((schedule) => (
                  <TableRow key={schedule.id}>
                    <TableCell className="font-medium">
                      {schedule.examName}
                    </TableCell>
                    <TableCell>{schedule.subjectName}</TableCell>
                    <TableCell>
                      {schedule.className}
                      {schedule.sectionName
                        ? ` · ${schedule.sectionName}`
                        : " · Whole class"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatExamDate(schedule.exam_date)}
                    </TableCell>
                    <TableCell>
                      {markCounts.get(schedule.id)?.entered ?? 0} mark(s)
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link
                            href={`/dashboard/teacher/examinations/${schedule.exam_id}/schedules/${schedule.id}/marks`}
                          >
                            Enter marks
                          </Link>
                        </Button>
                        <Button variant="secondary" size="sm" asChild>
                          <Link
                            href={`/dashboard/teacher/examinations/${schedule.exam_id}/schedules/${schedule.id}/evaluation`}
                          >
                            Evaluation workspace
                          </Link>
                        </Button>
                      </div>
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
