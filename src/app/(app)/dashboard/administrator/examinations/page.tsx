import type { Metadata } from "next";
import Link from "next/link";
import { Award, Plus } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { DeleteForm } from "@/components/shared/delete-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ExamForm } from "@/features/examinations/components/exam-form";
import {
  examTypeLabel,
  formatExamDate,
} from "@/features/examinations/format";
import { deleteExamAction } from "@/features/examinations/server/actions";
import {
  getExamOptions,
  listExams,
} from "@/features/examinations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Examinations",
};

export const instant = false;

export default async function AdminExaminationsPage() {
  await requireRoleAccess("administrator");

  const [options, exams] = await Promise.all([getExamOptions(), listExams()]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Examinations"
        description="Plan assessment windows, build the exam timetable and publish it to students and guardians."
        actions={
          <Button asChild>
            <Link href="/dashboard/administrator/examinations/new">
              <Plus className="size-4" aria-hidden />
              Create exam
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Create exam"
        description="An exam is a named assessment window. Papers are added on the exam page."
      >
        <ExamForm
          mode="create"
          options={options}
          cancelHref="/dashboard/administrator/examinations"
        />
      </SectionCard>

      <SectionCard
        title="Exam calendar"
        description="Draft exams are visible to staff only until they are published."
      >
        {exams.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No exams yet"
            description="Create the first exam, then add papers to build its timetable."
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exam</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Academic year</TableHead>
                  <TableHead>Window</TableHead>
                  <TableHead>Papers</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {exams.map((exam) => (
                  <TableRow key={exam.id}>
                    <TableCell>
                      <Link
                        className="font-medium text-foreground underline-offset-4 hover:underline"
                        href={`/dashboard/administrator/examinations/${exam.id}`}
                      >
                        {exam.name}
                      </Link>
                    </TableCell>
                    <TableCell>{examTypeLabel(exam.exam_type)}</TableCell>
                    <TableCell>{exam.academicYearName}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatExamDate(exam.starts_on)} –{" "}
                      {formatExamDate(exam.ends_on)}
                    </TableCell>
                    <TableCell>{exam.scheduleCount}</TableCell>
                    <TableCell>
                      <Badge variant={exam.published_at ? "secondary" : "outline"}>
                        {exam.published_at ? "Published" : "Draft"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" asChild>
                          <Link
                            href={`/dashboard/administrator/examinations/${exam.id}`}
                          >
                            Open
                          </Link>
                        </Button>
                        <Button variant="ghost" size="sm" asChild>
                          <Link
                            href={`/dashboard/administrator/examinations/${exam.id}/edit`}
                          >
                            Edit
                          </Link>
                        </Button>
                        <DeleteForm
                          action={deleteExamAction}
                          id={exam.id}
                          label="Delete"
                          confirmMessage={`Delete ${exam.name} and all ${exam.scheduleCount} paper(s)?`}
                        />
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
