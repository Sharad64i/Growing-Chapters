import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { ExamForm } from "@/features/examinations/components/exam-form";
import { getExamById, getExamOptions } from "@/features/examinations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Edit exam",
};

export const instant = false;

export default async function AdminEditExamPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  await requireRoleAccess("administrator");

  const { examId } = await params;
  const [exam, options] = await Promise.all([
    getExamById(examId),
    getExamOptions(),
  ]);

  if (!exam) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Edit exam"
        description="Update the assessment window. Existing papers stay attached to the exam."
        actions={
          <Button variant="outline" asChild>
            <Link href={`/dashboard/administrator/examinations/${exam.id}`}>
              <ArrowLeft className="size-4" aria-hidden />
              Back to exam
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Exam details"
        description="Saving a shorter window does not delete papers outside the new dates; adjust those papers separately."
      >
        <ExamForm
          mode="edit"
          exam={exam}
          options={options}
          cancelHref={`/dashboard/administrator/examinations/${exam.id}`}
        />
      </SectionCard>
    </div>
  );
}
