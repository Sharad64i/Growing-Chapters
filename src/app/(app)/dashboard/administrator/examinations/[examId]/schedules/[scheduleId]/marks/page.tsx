import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { ExamMarksForm } from "@/features/examinations/components/exam-marks-form";
import { formatExamDate } from "@/features/examinations/format";
import { getExamMarksheet } from "@/features/examinations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Enter exam marks",
};

export const instant = false;

export default async function AdminExamMarksPage({
  params,
}: {
  params: Promise<{ examId: string; scheduleId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { examId, scheduleId } = await params;
  const marksheet = await getExamMarksheet(examId, scheduleId);

  if (!marksheet) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Enter exam marks"
        description={`${marksheet.schedule.subjectName} · ${marksheet.schedule.className}${
          marksheet.schedule.sectionName
            ? ` · Section ${marksheet.schedule.sectionName}`
            : ""
        } · ${formatExamDate(marksheet.schedule.exam_date)}`}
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
        title="Marks entry"
        description={
          marksheet.exam.published_at
            ? "This exam is published. Saved marks are visible to students and guardians immediately."
            : "This exam is still a draft. Marks stay hidden from students and guardians until the exam is published."
        }
      >
        <ExamMarksForm marksheet={marksheet} />
      </SectionCard>
    </div>
  );
}
