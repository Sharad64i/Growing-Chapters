import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { ExamScheduleForm } from "@/features/examinations/components/exam-schedule-form";
import {
  getExamDetail,
  getExamOptions,
} from "@/features/examinations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Edit exam paper",
};

export const instant = false;

export default async function AdminEditExamSchedulePage({
  params,
}: {
  params: Promise<{ examId: string; scheduleId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { examId, scheduleId } = await params;
  const [detail, options] = await Promise.all([
    getExamDetail(examId),
    getExamOptions(),
  ]);

  if (!detail) {
    notFound();
  }

  const schedule = detail.schedules.find((row) => row.id === scheduleId);

  if (!schedule) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Edit exam paper"
        description={`${detail.exam.name} · ${schedule.subjectName} · ${schedule.className}${
          schedule.sectionName ? ` · ${schedule.sectionName}` : ""
        }`}
        actions={
          <Button variant="outline" asChild>
            <Link href={`/dashboard/administrator/examinations/${examId}`}>
              <ArrowLeft className="size-4" aria-hidden />
              Back to exam
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Paper details"
        description="Conflict checks run on every save."
      >
        <ExamScheduleForm
          mode="edit"
          exam={detail.exam}
          schedule={schedule}
          options={options}
          cancelHref={`/dashboard/administrator/examinations/${examId}`}
        />
      </SectionCard>
    </div>
  );
}
