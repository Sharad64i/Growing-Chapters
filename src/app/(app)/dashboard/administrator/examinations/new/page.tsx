import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { ExamForm } from "@/features/examinations/components/exam-form";
import { getExamOptions } from "@/features/examinations/server/queries";
import { requireRoleAccess } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Create exam",
};

export const instant = false;

export default async function AdminNewExamPage() {
  await requireRoleAccess("administrator");

  const options = await getExamOptions();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academics"
        title="Create exam"
        description="Name the assessment window, choose its type and decide when students can see it."
        actions={
          <Button variant="outline" asChild>
            <Link href="/dashboard/administrator/examinations">
              <ArrowLeft className="size-4" aria-hidden />
              Back to examinations
            </Link>
          </Button>
        }
      />

      <SectionCard
        title="Exam details"
        description="Papers are added after the exam is created."
      >
        <ExamForm
          mode="create"
          options={options}
          cancelHref="/dashboard/administrator/examinations"
        />
      </SectionCard>
    </div>
  );
}
